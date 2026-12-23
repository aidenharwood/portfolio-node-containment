import type { CreatureDefinition } from '../../combat/creatures.ts';
import type { GearMotif } from '../../gear/items.ts';
import { beast, killExperience } from '../catalog/creatureKit.ts';
import { UPPER_FLOOR_CREATURES } from './upperFloors.ts';

const GALLERY_LOOT = [{ itemId: 'trace-dust', count: 1, chance: 0.5 }] as const;

interface GalleryThreat {
  readonly id: string;
  readonly name: string;
  readonly examine: string;
  readonly model: CreatureDefinition['model'];
  readonly guard: GearMotif;
  readonly defence: number;
  readonly attack: CreatureDefinition['attack'];
}

const gallery = (threat: GalleryThreat): CreatureDefinition => ({
  ...threat,
  level: 1,
  integrity: 6,
  aggroRadius: 0,
  leashRadius: 4,
  wanderRadius: 1,
  respawnTicks: 10,
  experience: killExperience(1, 6),
  loot: [],
});

const blow: CreatureDefinition['attack'] = { style: 'melee', accuracy: 0, maxHit: 1, range: 1, speedTicks: 6 };
const pulse: CreatureDefinition['attack'] = { style: 'psionic', accuracy: 0, maxHit: 1, range: 2, speedTicks: 6 };

const WATERWORKS_LIFE: readonly CreatureDefinition[] = [
  gallery({ id: 'training-drone', name: 'Needle Turret', model: 'needleTurret', guard: 'skirmisher', defence: 0, attack: blow, examine: 'Autonomous perimeter gun. Its optics cannot track a target at arm’s length.' }),
  gallery({ id: 'echo-decoy', name: 'Static Veil', model: 'staticVeil', guard: 'warden', defence: 1, attack: { ...pulse, projectile: 'pulse' }, examine: 'A face in the noise between two security feeds. A coil dart interrupts the signal.' }),
  gallery({ id: 'plated-drone', name: 'Riot Frame', model: 'riotFrame', guard: 'bulwark', defence: 1, attack: blow, examine: 'A powered restraint suit with no operator. A psi focus can reach the nervous tissue inside.' }),
  {
    id: 'well-echo',
    name: 'Pipe Mimic',
    designation: 'W1-013',
    examine: 'An eye at the centre of a standing wave. Your reflection blinks when it does.',
    model: 'redaction',
    level: 1,
    integrity: 5,
    defence: 0,
    attack: pulse,
    aggroRadius: 0,
    leashRadius: 4,
    wanderRadius: 2,
    respawnTicks: 12,
    experience: killExperience(1, 5),
    loot: GALLERY_LOOT,
    containment: { containmentClass: 'safe', procedures: 'Isolate both feeds. Weaken the echo, catch it alive and seal its resonance in the wet well.', loot: [{ itemId: 'trace-dust', count: 2, chance: 1 }] },
  },
];

const STREET_LIFE: readonly CreatureDefinition[] = [
  beast({
    id: 'wire-crawler', name: 'Wire Crawler', model: 'scrapCrawler', level: 2, wander: 2,
    examine: 'An autonomous recycler with a taste for live cables. The tracking label is under its tongue.',
    loot: [{ itemId: 'scrap-metal', count: 1, chance: 0.5 }, { itemId: 'copper-wire', count: 1, chance: 0.2 }, { itemId: 'ratcatchers-gloves', count: 1, chance: 0.01 }],
  }),
  beast({
    id: 'patch-jay', name: 'Patch Jay', model: 'scrapMagpie', level: 1, wander: 2,
    examine: 'A surveillance bird stitched together from courier drones. It recites addresses in its sleep.',
    loot: [{ itemId: 'rag-bundle', count: 1, chance: 0.35 }, { itemId: 'scrap-metal', count: 1, chance: 0.25 }, { itemId: 'feather-cap', count: 1, chance: 0.01 }, { itemId: 'traffic-cone', count: 1, chance: 0.01 }],
  }),
  beast({
    id: 'drill-sentry', name: 'Stray Sentry', model: 'trainingDrone', level: 3, style: 'ranged', range: 4, projectile: 'dart', wander: 2,
    examine: 'An MCorp sentry gun that walked off its post on its own legs. It still reads you your rights between shots.',
    loot: [{ itemId: 'scrap-metal', count: 1, chance: 0.5 }, { itemId: 'copper-wire', count: 1, chance: 0.25 }, { itemId: 'trace-dust', count: 1, chance: 0.2 }, { itemId: 'halt-sign', count: 1, chance: 0.012 }],
  }),
];

const CLINIC_LIFE: readonly CreatureDefinition[] = [
  beast({
    id: 'c4-orderly', name: 'Night Orderly', model: 'monitor', level: 3, style: 'psionic', range: 3, wander: 2,
    examine: 'An automatic nurse that diagnoses wakefulness as a fault. Its screen shows your last dream.',
    loot: [{ itemId: 'copper-wire', count: 1, chance: 0.45 }, { itemId: 'trace-dust', count: 1, chance: 0.3 }, { itemId: 'strays-collar', count: 1, chance: 0.01 }, { itemId: 'wet-floor-board', count: 1, chance: 0.012 }],
  }),
  beast({
    id: 'c4-blink', name: 'Borrowed Blink', model: 'staticVeil', designation: 'C4-008', level: 3, style: 'psionic', range: 2, wander: 2,
    examine: 'A second of lost time, caught between two eyelids. You can still hear someone knocking.',
    loot: [{ itemId: 'trace-dust', count: 1, chance: 0.5 }, { itemId: 'borrowed-eye', count: 1, chance: 0.012 }],
    containment: {
      containmentClass: 'safe',
      requiredLevel: 1,
      procedures: 'Interrupt its loop. Weaken a Blink, contain it alive and seal the borrowed second at Bed 08.',
      loot: [{ itemId: 'trace-dust', count: 2, chance: 1 }],
    },
  }),
];

export const MERIDIAN_CREATURES: readonly CreatureDefinition[] = [...WATERWORKS_LIFE, ...STREET_LIFE, ...CLINIC_LIFE, ...UPPER_FLOOR_CREATURES];
