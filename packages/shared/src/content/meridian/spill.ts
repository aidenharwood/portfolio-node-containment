import { boostTicksForMinutes } from '../../character/boosts.ts';
import type { RecipeDefinition } from '../../crafting/recipes.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import type { WorldObjectDefinition } from '../../world/entities.ts';
import { active, completed } from '../catalog/dialogueKit.ts';
import { gear } from '../gearItem.ts';
import { fixture, read, trade } from './fixtureKit.ts';
import { ADMISSIONS, CLINIC, CLINIC_DOOR, LONG_BLINK, RELAYS, SPILL, UNIT_THIRTEEN, WAKE_SIGNAL } from './places.ts';

const STEADY_PIN = gear({
  id: 'steady-pin', name: 'Steady Pin', slot: 'implant', icon: 'implant', rarity: 'standard',
  examine: 'A repurposed tremor monitor. Ro shaved off the MCorp patient number.',
  visual: { primary: '#773467', secondary: '#412539', emissive: '#ff6ba3' },
  stats: { accuracy: 2 }, requires: {}, value: 12,
});

const QUIET_LOOP = gear({
  id: 'quiet-loop', name: 'Quiet Loop', slot: 'implant', icon: 'implant', rarity: 'standard',
  examine: 'A copper coil behind the ear. When the voices start, it puts them on hold.',
  visual: { primary: '#357776', secondary: '#153238', emissive: '#80ffbf' },
  stats: { cognitiveWard: 2 }, requires: {}, value: 12,
});

const WAKE_STRIP: ItemDefinition = {
  id: 'wake-strip', name: 'Wake Strip', icon: 'sheet', iconColors: ['#85fcd2', '#9d60ff'], rarity: 'standard',
  category: 'consumable', maxStack: 1, value: 14, examine: 'A little dissolving film. The label guarantees one Tuesday per week.',
  consumable: { kind: 'medicine', verb: 'Apply', heal: 4, boost: { stats: { cognitiveWard: 3 }, durationTicks: boostTicksForMinutes(3) } },
};

export const SPILL_ITEMS: readonly ItemDefinition[] = [STEADY_PIN, QUIET_LOOP, WAKE_STRIP];

export const SPILL_RECIPES: readonly RecipeDefinition[] = [
  ...[STEADY_PIN, QUIET_LOOP].map((item): RecipeDefinition => ({
    id: `fabricator:${item.id}`, station: 'fabricator', skill: 'engineering', level: 4,
    inputs: [{ itemId: 'scrap-plating', count: 1 }, { itemId: 'copper-wire', count: 2 }, { itemId: 'trace-dust', count: 1 }],
    output: { itemId: item.id, count: 1 }, ticks: 5, experience: 0.9,
  })),
  {
    id: 'synthesiser:wake-strip', station: 'synthesiser', skill: 'biochemistry', level: 6,
    inputs: [{ itemId: 'rag-bundle', count: 1 }, { itemId: 'hand-leaf-cutting', count: 1 }, { itemId: 'trace-dust', count: 2 }],
    output: { itemId: WAKE_STRIP.id, count: 1 }, ticks: 5, experience: 1.2,
  },
];

const small = (color: string): WorldObjectDefinition['light'] => ({ color, radius: 3, intensity: 0.75 });
const large = (color: string): WorldObjectDefinition['light'] => ({ color, radius: 5, intensity: 0.75 });

const PILLOW_COURT: readonly WorldObjectDefinition[] = [
  fixture({ id: 'sp-bunks', model: 'hotBunks', name: 'Hot bunks', size: [6, 4], light: large('#e87031'), examine: 'Three shifts share each bed. There are four sets of boots outside.' }),
  fixture({ id: 'sp-cages', model: 'podCourt', name: 'Capsule court', size: [5, 3], light: large('#bd47ff'), examine: 'An old tram carriage subdivided into thirty-six legal addresses.' }),
  fixture({ id: 'sp-marker', model: 'spillLight', name: 'Night light', light: small('#51ffac'), examine: 'Residents keep the light on for the walk home.' }),
  fixture({
    id: 'sp-routes', model: 'spillSign', name: 'Spill directory', light: small('#ab72ff'),
    examine: 'An MCorp map corrected in permanent marker.',
    interactions: [read('THE SPILL · North bridge to C4. South bridge to the Cut for implants. Trams north of Pillow Court. Both bridges run east to Floodline.')],
  }),
  fixture({
    id: 'sp-meter', model: 'rentClock', name: 'Rent clock', light: small('#ff8737'),
    examine: 'A little thermal printer bills the bunks by the minute.',
    interactions: [read('Bed 08 · 06:00–14:00. Bed 08 · 14:00–22:00. Bed 08 · 22:00–06:00. Bed 08 · 06:00–06:00. Occupant still inside.')],
  }),
  fixture({ id: 'sp-pin', model: 'pinBooth', name: 'PIN · Ro’s optics', size: [3, 2], light: small('#ff2b78'), examine: 'A surgical arm pinches a tiny pink stabiliser. The registration sticker is a bus ticket.', interactions: [trade('pin-optics')] }),
  fixture({ id: 'sp-loop', model: 'loopBooth', name: 'LOOP · Jax’s implants', size: [3, 2], light: small('#54ffae'), examine: 'The return tray is full of hearing aids and one very small ear.', interactions: [trade('loop-audio')] }),
  fixture({ id: 'sp-night', model: 'nightBooth', name: 'Night dispensary', size: [3, 2], light: small('#be5fff'), examine: 'A bank of chilled drawers on the clinic supply circuit.', interactions: [trade('night-doses')] }),
];

const hatch = (id: string, name: string, position: typeof CLINIC_DOOR): WorldObjectDefinition =>
  fixture({
    id, model: 'clinicHatch', name: `Maintenance lift to ${name}`, light: small('#ffb62c'),
    examine: 'A one-person lift inside a pneumatic bed-linen duct.',
    interactions: [
      {
        verb: `Ride to ${name}`,
        conditions: [completed(LONG_BLINK)],
        failureText: 'Nell can release the lift after The Long Blink.',
        effects: [{ type: 'teleport', districtId: SPILL, position }],
      },
    ],
  });

const SLEEP_CLINIC: readonly WorldObjectDefinition[] = [
  fixture({
    id: 'c4-clinic', model: 'sleepClinic', name: 'C4 · Sleep Clinic', size: [8, 5], light: large('#c873ff'),
    examine: 'MCorp Somatics buys sleep in eight-hour lots. The sign outside never blinks.',
    interactions: [
      {
        verb: 'Descend into C4',
        conditions: [completed(UNIT_THIRTEEN)],
        failureText: 'MCorp requires W1 clearance. Finish Unit Thirteen, then talk to Nell outside.',
        effects: [{ type: 'teleport', districtId: CLINIC, position: ADMISSIONS }],
      },
    ],
  }),
  fixture({
    id: 'c4-exit', model: 'clinicLift', name: 'Emergency lift', size: [4, 2], light: large('#63ffd1'),
    examine: 'The circuit is independent of ward power.',
    interactions: [{ verb: 'Return to the Spill', effects: [{ type: 'teleport', districtId: SPILL, position: CLINIC_DOOR }] }],
  }),
  fixture({
    id: 'c4-register', model: 'wardRegister', name: 'Admissions register', size: [2, 1], light: small('#63ffd1'),
    examine: 'A receipt for eight hours of sleep. Interest accrues by the second.',
    interactions: [read('Bed 08 · MON 05:59:59. Pea strikes glass. MON 05:59:59. Pea strikes glass. Carry the last second through Pulse, Voice and Sight. Start at 1 in the west.')],
  }),
  fixture({
    id: 'c4-pod', model: 'wardPod', name: 'Rental pod', size: [2, 2], light: small('#705ce3'),
    examine: 'The mattress rises and falls under an empty sheet.',
    interactions: [read('MCorp Somatics · By lying down you agree that any dreams, memories or dependants found in your sleep become company property.')],
  }),
  ...RELAYS.map(({ id, model, name, color, text }, index) =>
    fixture({
      id, model, name, size: [2, 2], light: small(color),
      examine: 'A ward battery. Each carries one second of a stranger’s life.',
      interactions: [
        {
          verb: 'Relay memory',
          conditions: [active(LONG_BLINK, 'circuit')],
          failureText: 'Read Nell’s file in Admissions to start the relay.',
          effects: [{ type: 'relaySignal', signal: WAKE_SIGNAL, stages: RELAYS.map((relay) => relay.name), index, seconds: 45, text }],
        },
      ],
    }),
  ),
  fixture({
    id: 'c4-bed', model: 'loopBed', name: 'Bed 08', size: [4, 3], light: large('#ff287c'),
    examine: 'There is a tiny green dent in the glass.',
    interactions: [
      {
        verb: 'Re-contain',
        conditions: [active(LONG_BLINK, 'seal')],
        oncePerCharacter: true,
        failureText: 'Finish the relay and capture a live Borrowed Blink for Nell.',
        alreadyUsedText: 'C4 contained. MON 06:00:01. A pea rolls under the bed.',
        effects: [{ type: 'notify', text: 'C4 CONTAINED · 06:00:00. The pea bounces off the window. Tuesday begins.' }],
      },
    ],
  }),
  hatch('c4-down', 'the Cut', { x: 42, y: 40 }),
  hatch('c4-up', 'C4', { x: 44, y: 21 }),
];

export const SPILL_OBJECTS: readonly WorldObjectDefinition[] = [...PILLOW_COURT, ...SLEEP_CLINIC];

export const SPILL_SIGNATURES = ['sp-marker', 'sp-bunks', 'sp-pin', 'c4-clinic'] as const;
