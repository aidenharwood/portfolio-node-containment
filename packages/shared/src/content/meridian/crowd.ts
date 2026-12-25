import type { CharacterAppearance, Uniform } from '../../character/appearance.ts';
import type { NpcDefinition } from '../../world/entities.ts';

type Look = readonly [physique: CharacterAppearance['physique'], bodyType: CharacterAppearance['bodyType'], height: number, skin: string, hair: CharacterAppearance['hairStyle'], hairColor: string, extra?: Partial<CharacterAppearance>];

interface PasserBy {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly uniform: Uniform;
  readonly examine: string;
  readonly greetings: readonly string[];
  readonly looks: readonly Look[];
}

const PASSERS_BY: readonly PasserBy[] = [
  {
    id: 'commuter', name: 'Commuter', title: 'Early shift', uniform: 'civic',
    examine: 'Walking fast and looking at nothing. The badge on the lanyard faces inwards.',
    greetings: ['Can’t stop. The tram counts.', 'Is it Thursday? Don’t tell me.', 'I’d be late, but they moved the clock.'],
    looks: [['male', 'average', 1, '#d9a37f', 'swept', '#2a2430'], ['female', 'slight', 0.96, '#7a4a30', 'bun', '#1d1a22'], ['male', 'broad', 1.04, '#a5694a', 'buzz', '#8a8f98', { augment: 'neuralPort' }]],
  },
  {
    id: 'clerk', name: 'Registry clerk', title: 'On a break', uniform: 'records',
    examine: 'Ink on both cuffs, and a folded form in every pocket.',
    greetings: ['Ask at window three. Window three will ask you.', 'I stamp them. I don’t read them.', 'You look like somebody I filed.'],
    looks: [['female', 'average', 0.98, '#f0cdb4', 'crop', '#6a4a30'], ['male', 'slight', 1.02, '#603925', 'crop', '#1b1a20', { augment: 'ocularImplant' }], ['female', 'broad', 0.97, '#c98f66', 'long', '#a8342e']],
  },
  {
    id: 'dockhand', name: 'Dockhand', title: 'Riverbus crew', uniform: 'workshop',
    examine: 'Hands like rope. The goggles have never been clean.',
    greetings: ['River’s up again.', 'If a crate knocks, knock back. Twice.', 'Off at ten. Same ten as yesterday.'],
    looks: [['male', 'broad', 1.05, '#8a5537', 'shaved', '#1b1a20', { faceMark: 'scarBrow' }], ['female', 'broad', 1, '#e0b596', 'braids', '#c8702f'], ['male', 'average', 0.98, '#e8c4a5', 'mohawk', '#38c4dc']],
  },
  {
    id: 'shopper', name: 'Shopper', title: 'Ration day', uniform: 'market',
    examine: 'A string bag, two tins and a coupon for a third.',
    greetings: ['Eel’s gone up. Eel never comes down.', 'They had lemons once. Ask anybody.', 'Don’t join the queue unless you mean it.'],
    looks: [['female', 'broad', 0.95, '#dca67f', 'bun', '#d8d2c6'], ['male', 'slight', 0.97, '#935f4a', 'swept', '#33202a'], ['female', 'average', 1.02, '#6b3f28', 'long', '#1d1a22', { faceMark: 'freckles' }]],
  },
  {
    id: 'courier', name: 'Courier', title: 'Between drops', uniform: 'courier',
    examine: 'Something in the bag is ticking. It might be the courier.',
    greetings: ['Sign here. No, the other here.', 'Can’t talk. It’s still warm.', 'Number thirteen again. Nobody ever answers at thirteen.'],
    looks: [['female', 'slight', 0.98, '#c1865c', 'undercut', '#bd47ff'], ['male', 'slight', 1.01, '#f6d7c3', 'crop', '#ff8a3a'], ['female', 'average', 1.03, '#8d5a3c', 'mohawk', '#53edb2']],
  },
  {
    id: 'night-owl', name: 'Night owl', title: 'Off to the Bright Room', uniform: 'street',
    examine: 'Chrome to the elbow, and last night’s stamp on the back of the hand.',
    greetings: ['It’s always last night somewhere.', 'Is it open? Is anything open?', 'I had a coat when I went in.'],
    looks: [['female', 'slight', 1.01, '#f0c9a8', 'long', '#ff5fa2', { augment: 'circuitTrace' }], ['male', 'average', 1.03, '#4f2f20', 'undercut', '#5fd1b8'], ['female', 'average', 0.97, '#ac7445', 'mohawk', '#fa365b', { augment: 'ocularImplant' }]],
  },
  {
    id: 'fitter', name: 'Works fitter', title: 'Stillwater, back shift', uniform: 'siteEngineer',
    examine: 'A spanner on a wrist strap, and a dosimeter turned to face the wrong way.',
    greetings: ['Pressure’s fine. Stop asking about the pressure.', 'Don’t drink from the left one.', 'Six valves. I counted six.'],
    looks: [['male', 'average', 1.02, '#be8256', 'crop', '#432526'], ['female', 'average', 0.99, '#603925', 'buzz', '#1b1a20'], ['male', 'broad', 1.03, '#e2b48e', 'buzz', '#c8702f', { faceMark: 'burnMark' }]],
  },
  {
    id: 'loader', name: 'Loader', title: 'Supply', uniform: 'siteSupply',
    examine: 'One glove. The other left in a crate this morning.',
    greetings: ['Mind your back.', 'Nothing in it. That’s why it takes two of us.', 'They wanted it yesterday, so I’m taking the long way.'],
    looks: [['female', 'broad', 1.02, '#a8664b', 'crop', '#ffaf2a'], ['male', 'broad', 1.05, '#7a4a30', 'shaved', '#1b1a20'], ['male', 'average', 0.96, '#dea67f', 'braids', '#6a4a30']],
  },
  {
    id: 'orderly', name: 'Orderly', title: 'Clinic rounds', uniform: 'clinic',
    examine: 'Soft shoes, loud keys.',
    greetings: ['Sleeping well? Good. Don’t start.', 'I’m only on my break.', 'We had a spare bed on Monday. It’s still Monday.'],
    looks: [['male', 'slight', 1, '#c88a60', 'swept', '#eef2f4'], ['female', 'average', 1.01, '#e8c4a5', 'braids', '#3a2f52'], ['male', 'average', 0.98, '#603925', 'crop', '#2a2430']],
  },
  {
    id: 'sweeper', name: 'Sweeper', title: 'Street Care', uniform: 'salvage',
    examine: 'The broom is issued. The coat was found.',
    greetings: ['I did this bit already.', 'You’d be surprised what people put down.', 'The rain does half of it. It doesn’t get paid either.'],
    looks: [['female', 'average', 0.97, '#935f4a', 'bun', '#8a8f98'], ['male', 'slight', 0.99, '#d9a37f', 'buzz', '#d8d2c6'], ['female', 'broad', 0.96, '#603925', 'crop', '#c9c4ba']],
  },
  {
    id: 'patrol', name: 'Street watch', title: 'MCorp patrol', uniform: 'security',
    examine: 'The headset says your name a moment before you do.',
    greetings: ['Keep moving. Thank you.', 'Everything’s in order. It says so here.', 'We’ve had no complaints. We collected them all.'],
    looks: [['female', 'average', 1.03, '#eac0a0', 'buzz', '#1b1a20'], ['male', 'broad', 1.05, '#8d5a3c', 'crop', '#1d1a22'], ['male', 'average', 1.02, '#f0cdb4', 'undercut', '#6a4a30', { faceMark: 'barcodeTattoo' }]],
  },
  {
    id: 'grower', name: 'Allotment holder', title: 'Ration Garden', uniform: 'field',
    examine: 'Soil on both knees, and a marrow under one arm that hums a little.',
    greetings: ['Mind the beans.', 'It’s all edible. Some of it minds.', 'Rain’s good for them. This rain is, mostly.'],
    looks: [['male', 'average', 0.97, '#e0b596', 'crop', '#d8d2c6'], ['female', 'average', 0.98, '#6b3f28', 'braids', '#2f5a3a'], ['female', 'slight', 1, '#dea67f', 'swept', '#a8342e', { faceMark: 'freckles' }]],
  },
];

const dressed = (uniform: Uniform, [physique, bodyType, height, skinTone, hairStyle, hairColor, extra = {}]: Look): CharacterAppearance => ({
  uniform,
  physique,
  bodyType,
  height,
  skinTone,
  hairStyle,
  hairColor,
  eyeColor: '#3a2a1a',
  faceMark: 'none',
  augment: 'none',
  ...extra,
});

export const CITY_CROWD: readonly NpcDefinition[] = PASSERS_BY.flatMap(({ id, name, title, uniform, examine, greetings, looks }) =>
  looks.map((look, index): NpcDefinition => ({ id: `${id}-${index + 1}`, name, title, examine, greetings, appearance: dressed(uniform, look), gear: [], wanderRadius: 0 })),
);
