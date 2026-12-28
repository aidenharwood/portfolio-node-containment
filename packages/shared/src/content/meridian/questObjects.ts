import type { Condition } from '../../rules/conditions.ts';
import type { ObjectInteraction, WorldObjectDefinition } from '../../world/entities.ts';
import { active, completed } from '../catalog/dialogueKit.ts';
import type { Mount } from '../furnishingCatalogue.ts';
import { fixture, read, type Fixture } from './fixtureKit.ts';
import { BLOCK_SEVEN, CENTRAL, COMPLAINTS_GO_TO_SIX, FLOODLINE, ONE_MORE_GO, ONE_PLACE_EXTRA, OUTFALL_LANDING, RINSE_ROW_LANDING, RIVERSIDE_JETTY, SOMETHING_ON_THE_BALCONY, THE_THIRD_BOAT, THIRTEEN_LEFT_SHOES, VACANT_POSSESSION } from './places.ts';
import { CARRIED_HOME, PLANTED } from './quests/somethingOnTheBalcony.ts';
import { NAMED, STRUCK } from './quests/vacantPossession.ts';

export const during = (verb: string, questId: string, stepId: string, failureText: string, effects: ObjectInteraction['effects'] = [], more: readonly Condition[] = []): ObjectInteraction => ({
  verb,
  conditions: [active(questId, stepId), ...more],
  failureText,
  effects,
});

const piece = (spec: Fixture, mount: Mount, extra: Partial<NonNullable<WorldObjectDefinition['furnishing']>> = {}): WorldObjectDefinition => {
  const made = fixture(spec);
  return { ...made, furnishing: { ...made.furnishing!, mount, ...extra } };
};

const PIERS = {
  riverside: { name: 'Riverside', districtId: CENTRAL, position: RIVERSIDE_JETTY },
  rinseRow: { name: 'Rinse Row', districtId: FLOODLINE, position: RINSE_ROW_LANDING },
  outfall: { name: 'Outfall Quay', districtId: FLOODLINE, position: OUTFALL_LANDING },
} as const;

export const constanceTo = (pier: keyof typeof PIERS): ObjectInteraction => {
  const { name, districtId, position } = PIERS[pier];
  return {
    verb: `Board the Constance for ${name}`,
    conditions: [completed(THE_THIRD_BOAT)],
    failureText: 'The timetable has a sailing on it that nobody has crossed out, and there is no boat. Isk, at the Harbour Watch, sees one on her radar.',
    effects: [{ type: 'teleport', districtId, position }],
  };
};

const joPost = (id: string, text: string): WorldObjectDefinition =>
  fixture({ id, model: 'cordonPost', name: 'Jo’s marker post', stands: 'open', examine: 'A broom handle in a tin of sand, standing next to a wet footprint. A label is tied to it.', interactions: [read(text, 'Read the label')] });

export const QUEST_OBJECTS: readonly WorldObjectDefinition[] = [
  joPost('jo-post-pool', '“BY THE POOL. All thirteen stopped here to look at the water. One of them is a ballet shoe.”'),
  joPost('jo-post-gate', '“UNDER THE TALLY. Lots of shuffling. The board went up by one, thought about it, and went down again.”'),
  joPost('jo-post-door', '“OUTSIDE THE EXCHANGE. In through the door. Out again with a receipt.”'),
  piece({
    id: 'extra-place', model: 'cafeTable', name: 'The extra place', homes: ['street', 'canteen'], stands: 'open',
    examine: 'Place sixty-one, with the good fork. The chair is pulled out a little, as if somebody has only just gone.',
    interactions: [during('Lay the table', ONE_PLACE_EXTRA, 'serve', 'One place, one good fork and nobody sitting at it. Baptiste would know who it is for. Baptiste would like to know who it is for.')],
  }, 'free', { surface: true }),
  piece({
    id: 'restless-machine', model: 'vendingMachine', name: 'Restless vending machine', homes: ['shop', 'home'],
    examine: 'Lit up, humming and slightly out of breath. There are shoes under it.', light: { radius: 2, color: '#4fe3ff', intensity: 0.8 },
    interactions: [
      during('Listen', THIRTEEN_LEFT_SHOES, 'machine', 'It hums a little tune and shifts from foot to foot to foot.'),
      during('Fit the shoe', THIRTEEN_LEFT_SHOES, 'fit', 'It has all the shoes it can manage at the moment.'),
    ],
  }, 'backed'),
  fixture({
    id: 'bowl-dish', model: 'uplinkMast', name: 'Something made of bowls', size: [2, 2],
    examine: 'Soup bowls, scrap and a great deal of care.', light: { color: '#ffb84a', radius: 3, intensity: 0.7 },
    interactions: [read('Seven soup bowls, welded into a dish. A very small crawler looks up at you, and then back at the sky.', 'Look closer')],
  }),
  piece({
    id: 'balcony-plant', model: 'overgrownPlanter', name: 'Something that turned up by itself', homes: ['home', 'garden'],
    examine: 'It has more leaves than it had a minute ago. One of them waves.',
    interactions: [during('Give it the bud', SOMETHING_ON_THE_BALCONY, 'graft', 'It pats your hand with a leaf. It would like its bud back, please, and a reed tonic to settle it in.', [{ type: 'takeItem', itemId: 'stolen-bud' }, { type: 'takeItem', itemId: 'reed-tonic' }], [{ type: 'hasItem', itemId: 'stolen-bud' }, { type: 'hasItem', itemId: 'reed-tonic' }])],
  }, 'free'),
  fixture({
    id: 'quay-planter', model: 'overgrownPlanter', name: 'Quayside planter', stands: 'row',
    examine: 'Municipal soil, facing the water. Something could be very happy here.',
    interactions: [
      during('Plant it here', SOMETHING_ON_THE_BALCONY, 'tide', 'There is a good space in the middle, with a view of the tide.', [{ type: 'emitSignal', signal: PLANTED }]),
      during('Let it look, then go home', SOMETHING_ON_THE_BALCONY, 'tide', 'You look at the tide for a while. It looks back.', [{ type: 'emitSignal', signal: CARRIED_HOME }]),
    ],
  }),
  piece({
    id: 'watch-scope', model: 'mapTable', name: 'Harbour radar', homes: ['office', 'camp', 'civic', 'lab'],
    examine: 'A green line goes round and round. It always stops for a moment in the same place.', light: { radius: 2, color: '#3fbf7f', intensity: 0.6 },
    interactions: [read('Two boats in the river, sweeping slowly. And a third, exactly on time.', 'Watch')],
  }, 'free', { surface: true }),
  piece({
    id: 'sluice-bell', model: 'utilityPole', name: 'Bell post', homes: ['street', 'garden', 'home', 'works'],
    examine: 'A post with an iron hook. The hook is worn bright on the inside by something heavy that used to swing.',
    interactions: [during('Hang the bell and ring it', THE_THIRD_BOAT, 'ring', 'There is a hook here for a bell, and there has not been a bell for eighty years.')],
  }, 'free'),
  fixture({
    id: 'ferry-central', model: 'meridianPier', name: 'Riverside jetty', stands: 'open', size: [3, 2],
    examine: 'The city boat puts people ashore here. A second timetable hangs under the first, with one sailing on it, at ten at night.',
    interactions: [constanceTo('rinseRow'), constanceTo('outfall')],
  }),
  piece({
    id: 'box-seven', model: 'filingCabinet', name: 'Unclaimed boxes', homes: ['archive', 'post', 'office'],
    examine: 'Numbered drawers. Five, six, eight. You are almost sure.',
    interactions: [during('Look for box seven', BLOCK_SEVEN, 'box', 'Five, six, eight, nine. That seems right. Why did you stop to look?')],
  }, 'backed', { inRows: true }),
  piece({
    id: 'committee-table', model: 'table', name: 'Committee table', homes: ['cold', 'camp', 'freight', 'dormitory'],
    examine: 'Four chairs’ worth of table. The agenda is brick dust, with one finger-mark in it, at item three.',
    interactions: [during('Read out the motion', BLOCK_SEVEN, 'motion', 'You are not on the agenda.')],
  }, 'free', { surface: true }),
  piece({
    id: 'complaints-tray', model: 'desk', name: 'Complaints tray', homes: ['office', 'archive'],
    examine: 'IN and OUT. They are the same tray.', light: { radius: 3, color: '#ff4f7a', intensity: 0.7 },
    interactions: [during('Lodge the complaint', COMPLAINTS_GO_TO_SIX, 'tray', 'Your complaint must be on the proper form. Tove, in the lobby, hands them out.')],
  }, 'free', { surface: true, inRows: true }),
  piece({
    id: 'name-feed', model: 'serverRack', name: 'Name feed', homes: ['works', 'office', 'lab'],
    examine: 'One cable goes out to every register in the city. It is pulling, not pushing.', light: { radius: 4, color: '#ff3048', intensity: 0.9, flicker: true },
    interactions: [during('Shut it off', COMPLAINTS_GO_TO_SIX, 'feed', 'The switch is where you would expect it to be. You cannot remember why you wanted it.')],
  }, 'free', { inRows: true }),
  piece({
    id: 'machine-nine', model: 'arcadeCabinet', name: 'Machine nine', homes: ['shop', 'canteen'],
    examine: 'JORY. JORY. JORY. JORY. The high-score table has run out of other people.', light: { radius: 2, color: '#53edb2', intensity: 0.8 },
    interactions: [during('Take off the headset', ONE_MORE_GO, 'unplug', 'PRESS START. You think about it, and keep your hands in your pockets.')],
  }, 'backed', { inRows: true }),
  fixture({
    id: 'first-ledger', model: 'ledgerDesk', name: 'The first ledger', size: [2, 1], homes: ['garden', 'street', 'home', 'works'],
    examine: 'Everybody is in it. The last page has one line, and the line has no name on it.', light: { color: '#ffd08a', radius: 4, intensity: 0.8 },
    interactions: [
      during('Write his name in', VACANT_POSSESSION, 'ledger', 'The page is wet, and the pen will not move for you.', [{ type: 'emitSignal', signal: NAMED }]),
      during('Strike him out', VACANT_POSSESSION, 'ledger', 'The page is wet, and the pen will not move for you.', [{ type: 'emitSignal', signal: STRUCK }]),
    ],
  }),
];

export const QUEST_SIGNATURES = ['jo-post-gate', 'ferry-central'] as const;
