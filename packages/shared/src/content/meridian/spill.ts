import { boostTicksForMinutes } from '../../character/boosts.ts';
import type { RecipeDefinition } from '../../crafting/recipes.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import type { WorldObjectDefinition } from '../../world/entities.ts';
import { active, completed } from '../catalog/dialogueKit.ts';
import { during } from './questObjects.ts';
import { gear } from '../gearItem.ts';
import { fixture, read, trade } from './fixtureKit.ts';
import { ADMISSIONS, CLINIC, CLINIC_DOOR, RELAYS, SOMEBODY_ELSES_DREAM, SPILL, WAKE_SIGNAL } from './places.ts';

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
  consumable: { kind: 'medicine', verb: 'Apply', heal: 4, boost: { skill: 'psionics', levels: 2, durationTicks: boostTicksForMinutes(3) } },
};

export const SPILL_ITEMS: readonly ItemDefinition[] = [STEADY_PIN, QUIET_LOOP, WAKE_STRIP];

export const SPILL_RECIPES: readonly RecipeDefinition[] = [
  ...[STEADY_PIN, QUIET_LOOP].map((item): RecipeDefinition => ({
    id: `fabricator:${item.id}`, station: 'fabricator', skill: 'engineering', level: 4,
    inputs: [{ itemId: 'scrap-plating', count: 1 }, { itemId: 'copper-wire', count: 2 }, { itemId: 'trace-dust', count: 1 }],
    output: { itemId: item.id, count: 1 }, ticks: 5, experience: 40,
  })),
  {
    id: 'synthesiser:wake-strip', station: 'synthesiser', skill: 'biochemistry', level: 6,
    inputs: [{ itemId: 'rag-bundle', count: 1 }, { itemId: 'hand-leaf-cutting', count: 1 }, { itemId: 'trace-dust', count: 2 }],
    output: { itemId: WAKE_STRIP.id, count: 1 }, ticks: 5, experience: 22,
  },
];

const small = (color: string): WorldObjectDefinition['light'] => ({ color, radius: 3, intensity: 0.75 });
const large = (color: string): WorldObjectDefinition['light'] => ({ color, radius: 5, intensity: 0.75 });

const PILLOW_COURT: readonly WorldObjectDefinition[] = [
  fixture({ id: 'sp-marker', model: 'spillLight', name: 'Night light', light: small('#51ffac'), examine: 'Residents keep the light on for the walk home.' }),
  fixture({
    id: 'sp-routes', model: 'spillSign', name: 'Spill directory', light: small('#ab72ff'),
    examine: 'An MCorp map corrected in permanent marker.',
  }),
  fixture({
    id: 'sp-meter', model: 'rentClock', name: 'Rent clock', light: small('#ff8737'),
    examine: 'A little thermal printer bills the bunks by the minute.',
  }),
  fixture({ id: 'sp-pin', model: 'pinBooth', name: 'PIN · Ro’s optics', stands: 'backed', size: [3, 2], light: small('#ff2b78'), examine: 'A surgical arm pinches a tiny pink stabiliser. The registration sticker is a bus ticket.', interactions: [trade('pin-optics')] }),
  fixture({ id: 'sp-loop', model: 'loopBooth', name: 'LOOP · Jax’s implants', stands: 'backed', size: [3, 2], light: small('#54ffae'), examine: 'The return tray is full of hearing aids and one very small ear.', interactions: [trade('loop-audio')] }),
  fixture({ id: 'sp-night', model: 'nightBooth', name: 'Night dispensary', stands: 'backed', size: [3, 2], light: small('#be5fff'), examine: 'A bank of chilled drawers on the clinic supply circuit.', interactions: [trade('night-doses')] }),
];

const hatch = (id: string, name: string, position: typeof CLINIC_DOOR): WorldObjectDefinition =>
  fixture({
    id, model: 'clinicHatch', name: `Maintenance lift to ${name}`, light: small('#ffb62c'),
    examine: 'A one-person lift inside a pneumatic bed-linen duct.',
    interactions: [
      {
        verb: `Ride to ${name}`,
        conditions: [completed(SOMEBODY_ELSES_DREAM)],
        failureText: 'Locked. The panel reads BED 08 OCCUPIED. Oriel, on the rental ward, knows something about that.',
        effects: [{ type: 'teleport', districtId: SPILL, position }],
      },
    ],
  });

const SLEEP_CLINIC: readonly WorldObjectDefinition[] = [
  fixture({
    id: 'c4-clinic', model: 'wardLift', name: 'C4 ward lift', size: [4, 2], homes: ['medical'], light: large('#c873ff'),
    examine: 'MCorp Somatics buys sleep in eight-hour lots. The lift only ever goes down full.',
    interactions: [
      {
        verb: 'Descend into C4',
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
    interactions: [read('Eight hours, eight hours, eight hours. Everybody’s dreams, by the lot. Bed 08 has only ever had one customer.')],
  }),
  fixture({
    id: 'c4-pod', model: 'wardPod', name: 'Rental pod', size: [2, 2], homes: ['street', 'medical', 'ward'], light: small('#705ce3'),
    examine: 'The mattress rises and falls under an empty sheet.',
  }),
  ...RELAYS.map(({ id, model, name, color, text }, index) =>
    fixture({
      id, model, name, size: [2, 2], light: small(color),
      examine: 'A ward battery. Each carries one second of a stranger’s life.',
      interactions: [
        {
          verb: 'Pass the dream on',
          conditions: [active(SOMEBODY_ELSES_DREAM, 'carry')],
          failureText: 'The relay is warm and waiting. You are not carrying anybody’s dream.',
          effects: [{ type: 'relaySignal', signal: WAKE_SIGNAL, stages: RELAYS.map((relay) => relay.name), index, seconds: 45, text }],
        },
      ],
    }),
  ),
  fixture({
    id: 'c4-bed', model: 'loopBed', name: 'Bed 08', size: [4, 3], light: large('#ff287c'),
    examine: 'The sheets are turned down. There is sand in them.',
    interactions: [
      during('Return the dream', SOMEBODY_ELSES_DREAM, 'bed', 'Somebody has been sleeping here, very politely. They have made the bed.'),
    ],
  }),
  hatch('c4-down', 'the Cut', { x: 44, y: 37 }),
  hatch('c4-up', 'C4', { x: 44, y: 21 }),
];

export const SPILL_OBJECTS: readonly WorldObjectDefinition[] = [...PILLOW_COURT, ...SLEEP_CLINIC];

export const SPILL_SIGNATURES = ['sp-marker', 'sp-pin', 'sp-routes'] as const;
