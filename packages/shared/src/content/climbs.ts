import type { ObjectInteraction, WorldObjectDefinition } from '../world/entities.ts';
import type { FurnishingProfile } from './furnishingCatalogue.ts';
import { DRESSING_THEMES } from './prefabs/types.ts';

const climb = (verb: string, storeys: number): ObjectInteraction => ({ verb, effects: [{ type: 'climb', storeys }] });

const UP = climb('Climb up', 1);
const DOWN = climb('Climb down', -1);
const ANYWHERE: FurnishingProfile = { mount: 'free', homes: DRESSING_THEMES };

type Flight = Pick<WorldObjectDefinition, 'id' | 'model' | 'interactions'> & { readonly below?: true };

const flight = ({ below, ...rest }: Flight): WorldObjectDefinition => ({
  ...rest,
  name: 'Stairs',
  examine: 'Steel treads with a strip of light along every edge. The middle of each step is worn bright.',
  blocksMovement: true,
  footprint: { width: 2, height: 3 },
  furnishing: ANYWHERE,
  ...(below ? { opensFloor: true } : {}),
});

const ladder = ({ below, ...rest }: Flight): WorldObjectDefinition => ({
  ...rest,
  name: 'Ladder',
  examine: 'Rungs bolted to the wall and a hatch in the ceiling. Maintenance only, says the sticker. Everyone uses it.',
  blocksMovement: true,
  furnishing: ANYWHERE,
  ...(below ? { opensFloor: true } : {}),
});

export const liftStop = (stop: number, stops: number): string => `lift-${stop + 1}-of-${stops}`;

const liftRides = (stop: number, stops: number): ObjectInteraction[] => {
  const beside = [...(stop < stops - 1 ? [climb('Go up', 1)] : []), ...(stop > 0 ? [climb('Go down', -1)] : [])];
  const further = Array.from({ length: stops }, (_, other) => other - stop).filter((storeys) => Math.abs(storeys) > 1);
  return [...beside, ...further.map((storeys) => climb(`Ride to level ${stop + storeys + 1}`, storeys))];
};

const liftsWith = (stops: number): WorldObjectDefinition[] =>
  Array.from({ length: stops }, (_, stop): WorldObjectDefinition => ({
    id: liftStop(stop, stops),
    model: 'liftCabin',
    name: 'Lift',
    examine: `A glass car with a scuffed floor. The panel says level ${stop + 1} of ${stops}.`,
    blocksMovement: true,
    footprint: { width: 2, height: 2 },
    light: { radius: 4, color: '#bfe9ff', intensity: 0.8 },
    furnishing: ANYWHERE,
    interactions: liftRides(stop, stops),
  }));

const FEWEST_STOPS = 2;
const MOST_STOPS = 8;

export const CLIMB_OBJECTS: readonly WorldObjectDefinition[] = [
  flight({ id: 'stairs-up', model: 'stairsUp', interactions: [UP] }),
  flight({ id: 'stairs', model: 'stairs', interactions: [UP, DOWN], below: true }),
  flight({ id: 'stairs-down', model: 'stairsDown', interactions: [DOWN], below: true }),
  ladder({ id: 'ladder-up', model: 'ladderUp', interactions: [UP] }),
  ladder({ id: 'ladder', model: 'ladder', interactions: [UP, DOWN], below: true }),
  ladder({ id: 'ladder-down', model: 'ladderDown', interactions: [DOWN], below: true }),
  ...Array.from({ length: MOST_STOPS - FEWEST_STOPS + 1 }, (_, more) => liftsWith(FEWEST_STOPS + more)).flat(),
];
