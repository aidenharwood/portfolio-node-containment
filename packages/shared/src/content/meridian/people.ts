import type { CharacterAppearance, Uniform } from '../../character/appearance.ts';
import type { DialogueDefinition } from '../../dialogue/dialogue.ts';
import type { ShopId } from '../../economy/shop.ts';
import type { NpcDefinition } from '../../world/entities.ts';
import { FLOODLINE_ROUTES, SPILL_WIDTH } from './places.ts';

type Look = readonly [physique: CharacterAppearance['physique'], skin: string, hair: CharacterAppearance['hairStyle'], hairColor: string, extra?: Partial<CharacterAppearance>];

const look = ([physique, skinTone, hairStyle, hairColor, extra = {}]: Look): CharacterAppearance => ({
  physique,
  bodyType: 'average',
  height: 1,
  skinTone,
  hairStyle,
  hairColor,
  eyeColor: '#3a2a1a',
  faceMark: 'none',
  augment: 'none',
  ...extra,
});

interface Resident {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly examine: string;
  readonly uniform: Uniform;
  readonly look: Look;
  readonly says: string;
  readonly shop?: ShopId;
  readonly route?: NpcDefinition['route'];
}

const onFoot = (id: keyof typeof FLOODLINE_ROUTES): NpcDefinition['route'] => FLOODLINE_ROUTES[id].map((stop) => ({ ...stop, x: stop.x + SPILL_WIDTH }));

const RESIDENTS: readonly Resident[] = [
  { id: 'keeper-odile', name: 'Odile', title: 'Block 12 caretaker', uniform: 'civic', look: ['female', '#7a4a30', 'bun', '#d8d2c6'],
    examine: 'Twelve keys on her belt, and one empty hook she keeps polished.', says: 'Lobby, laundry, three floors of flats. The lift stops at four because MCorp welded it there. The stairs don’t stop at all. I stopped going up when somebody started coming down.' },
  { id: 'grower-tam', name: 'Tam', title: 'Unit 2, roof gardener', uniform: 'market', look: ['male', '#c98f66', 'swept', '#2f5a3a'],
    examine: 'Soil under every nail. The nearest soil is nine stops away.', says: 'I had trays up on the roof. Good light, clean rain. Then things started nesting between me and them. If you go up, tell the greens I’m sorry.' },
  { id: 'cook-ren', name: 'Ren', title: 'Unit 7, noodles by the door', uniform: 'market', look: ['female', '#e2b48e', 'braids', '#2b1a24'],
    examine: 'She stirs without looking. She is listening to the ceiling.', says: 'Use the cooker, everyone does. Twelve bowls a night, that’s the block. Last month I started finding thirteen washed up.' },
  { id: 'line-rae', name: 'Rae', title: 'Night Express', examine: 'An MCorp badge on a faded transit uniform.', uniform: 'street', look: ['female', '#935f4a', 'crop', '#e44075'], says: 'The Night Express runs to the Spill and back. If you get off and see this platform again, keep your eyes shut until the doors close.' },
  { id: 'courier-max', name: 'Max', title: 'Dispatch rider', examine: 'Their insulated satchel is dripping.', uniform: 'courier', look: ['male', '#be8256', 'mohawk', '#38c4dc'], says: 'Someone keeps ordering a single cup of water from a dead phone. Try picking it up, just up the street.' },
  { id: 'watch-jin', name: 'Jin', title: 'MCorp perimeter', examine: 'A second pulse is visible under the neck seal.', uniform: 'siteTactical', look: ['female', '#e8c4a5', 'bun', '#191824'], says: 'If asked, you were here for a routine filter change. If you hear yourself on the PA, get back in the lift.' },
  { id: 'dr-nia', name: 'Dr Nia', title: 'Exposure specialist', examine: 'Her badge photo is looking over her shoulder.', uniform: 'siteLead', look: ['female', '#92533b', 'braids', '#fff0d7', { augment: 'ocularImplant' }], says: 'I test the water every morning. Sometimes it tests me back.' },
  { id: 'tech-bo', name: 'Bo', title: 'Implant mechanic', examine: 'His prosthetic fingers double as a torque wrench.', uniform: 'siteEngineer', look: ['male', '#c88a60', 'bun', '#432526', { bodyType: 'broad' }], says: 'I keep spares. I also buy scrap.', shop: 'rig-lab' },
  { id: 'agent-sol', name: 'Agent Sol', title: 'Containment response', examine: 'Her helmet camera is covered in black tape.', uniform: 'siteTactical', look: ['female', '#693720', 'mohawk', '#fa365b', { faceMark: 'scarCheek' }], says: 'If a drain asks for your ID, keep walking. We’ve lost two technicians to the same sink.' },
  { id: 'logistics-uma', name: 'Uma', title: 'Eel Express', examine: 'A neat stack of ration chits, all bearing the same number.', uniform: 'siteSupply', look: ['female', '#c1865c', 'crop', '#553b90'], says: 'Raw protein, six scrip. Use the field cooker beside me.', shop: 'eel-express' },
  { id: 'pin-ro', name: 'Ro', title: 'Backstreet optician', uniform: 'workshop', look: ['female', '#a8664b', 'undercut', '#ee4779', { augment: 'ocularImplant' }], shop: 'pin-optics',
    examine: 'A jeweller’s loupe that screws straight into the socket.', says: 'Steady Pin. Holds your aim for you. Used to keep spoons level on the ward. I can still do the spoon thing if you like.' },
  { id: 'loop-jax', name: 'Jax', title: 'Unlicensed audiologist', uniform: 'market', look: ['male', '#603925', 'braids', '#53edb2', { augment: 'neuralPort' }], shop: 'loop-audio',
    examine: 'Both ears are on a lanyard for cleaning.', says: 'Hear your own name in the hum of the fridge? Quiet Loop cuts the psychic interference. If you hear mine, tell it I’ve moved.' },
  { id: 'aunt-viv', name: 'Auntie Viv', title: 'Bed broker', uniform: 'civic', look: ['female', '#915c43', 'bun', '#d0c6af'],
    examine: 'Twenty keys. They all have the same number.', says: 'Pillow Court rule one. Turn the pillow over when you leave. Rule two. If someone turns it back, get out and tell Nell at C4.' },
  { id: 'alarm-kez', name: 'Kez', title: 'Knocker-up', uniform: 'courier', look: ['male', '#dea67f', 'mohawk', '#ef7f22'],
    examine: 'Carries a very long pole and a bag of peas.', says: 'I wake people for the early tram. Pea against the window. Two if you’re deaf. Since the clinic went dark I’ve been through three kilos.' },
  { id: 'sleeper-nell', name: 'Nell', title: 'Night tenant', uniform: 'street', look: ['female', '#ac7445', 'crop', '#a861ed', { augment: 'neuralPort' }],
    examine: 'Her bedding is neatly rolled under one arm.', says: 'I sold C4 eight hours of sleep. I keep waking up halfway through yesterday.' },
  { id: 'washer-mina', name: 'Mina', title: 'Rinse Row laundry', uniform: 'market', look: ['female', '#8a5537', 'bun', '#ff398d', { augment: 'ocularImplant' }],
    examine: 'A wooden peg holds her hair up. Tiny socks are embroidered on her cuffs.', says: 'I do loads by the kilo. Memories cost extra.' },
  { id: 'deckhand-dew', name: 'Dew', title: 'Riverbus deckhand', uniform: 'civic', look: ['male', '#8a5537', 'buzz', '#e8e2d4', { augment: 'jawPlate', bodyType: 'broad' }],
    examine: 'A little padlock blinks on his throat mic.', says: 'Dew writes on his palm. “NO VOICE. ASK MY SISTER MINA.” He points west past the clothes lines.' },
  { id: 'runner-pip', name: 'Pip', title: 'Apron courier', uniform: 'courier', look: ['female', '#d9a37f', 'braids', '#5fd1b8', { faceMark: 'freckles' }], route: onFoot('runner-pip'),
    examine: 'Counts the aprons with her good hand. Counts again with the other one.', says: 'Six aprons out of EEL, seven back from WASH. Ask Mina about it. Follow the west road south and look for the spinning drum.' },
  { id: 'porter-gus', name: 'Gus', title: 'Clinic porter', uniform: 'clinic', look: ['male', '#6b3f28', 'mohawk', '#17d6ed', { bodyType: 'broad' }], route: onFoot('porter-gus'),
    examine: 'Carrying his noodles on a sterile instrument tray.', says: 'The clinic pays me for a six-minute break. I spend five of them waiting for CUP to finish arguing with my allergy implant.' },
  { id: 'reader-inez', name: 'Inez', title: 'Meter reader', uniform: 'workshop', look: ['female', '#f6d7c3', 'undercut', '#d8b46a', { augment: 'respirator' }], route: onFoot('reader-inez'),
    examine: 'The gauge on her wrist measures water pressure. Today it reads THURSDAY.', says: 'See those drums at the outfall? I left a ration in a case up there. If you can get past the sentries, it’s yours.' },
];

const say = (resident: Resident): DialogueDefinition => ({
  id: resident.id,
  entries: [{ node: 'start' }],
  nodes: {
    start: {
      speaker: 'npc',
      text: resident.says,
      options: [...(resident.shop ? [{ text: 'Show me what you have.', effects: [{ type: 'openShop' as const, shopId: resident.shop }], next: null }] : []), { text: 'Goodbye.', next: null }],
    },
  },
});

const npc = (resident: Resident): NpcDefinition => ({
  id: resident.id,
  name: resident.name,
  title: resident.title,
  examine: resident.examine,
  appearance: { ...look(resident.look), uniform: resident.uniform },
  gear: [],
  dialogueId: resident.id,
  ...(resident.shop ? { shopId: resident.shop } : {}),
  ...(resident.route ? { route: resident.route } : {}),
  wanderRadius: 0,
});

export const MERIDIAN_NPCS: readonly NpcDefinition[] = RESIDENTS.map(npc);

export const MERIDIAN_SMALL_TALK: readonly DialogueDefinition[] = RESIDENTS.map(say);
