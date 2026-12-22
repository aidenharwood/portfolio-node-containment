import type { AssemblyDefinition } from '../../world/assemblies.ts';
import type { WorldObjectDefinition } from '../../world/entities.ts';

const CAR = 'tram-car-door';

const carPiece = (id: string, model: WorldObjectDefinition['model']): WorldObjectDefinition => ({
  id,
  name: 'Night Express Car',
  examine: 'A car of the Night Express maglev, white with a pink stripe. It hangs a hand above the guideway on nothing at all, and hums when you lean on it.',
  model,
  blocksMovement: true,
  ...(id === CAR ? {} : { countsAs: CAR }),
  interactions: [{ verb: 'Board', effects: [{ type: 'openTramMap' }] }],
});

export const TRANSIT_OBJECTS: readonly WorldObjectDefinition[] = [
  carPiece('tram-car-nose-left', 'tramNoseLeft'),
  carPiece('tram-car-nose-right', 'tramNoseRight'),
  carPiece(CAR, 'tramDoor'),
  carPiece('tram-car-window', 'tramWindow'),
];

export const TRANSIT_ASSEMBLIES: readonly AssemblyDefinition[] = [
  {
    id: 'tram-car',
    name: 'Night Express Car',
    pieces: {
      L: { objectId: 'tram-car-nose-left' },
      R: { objectId: 'tram-car-nose-right' },
      D: { objectId: CAR },
      W: { objectId: 'tram-car-window' },
      l: { objectId: 'tram-car-nose-left', turns: 2 },
      r: { objectId: 'tram-car-nose-right', turns: 2 },
      d: { objectId: CAR, turns: 2 },
      w: { objectId: 'tram-car-window', turns: 2 },
    },
    layout: ['rdwwdl', 'LDWWDR'],
  },
];
