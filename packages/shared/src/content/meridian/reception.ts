import type { DoorDefinition } from '../../world/doors.ts';
import type { WorldObjectDefinition } from '../../world/entities.ts';
import { DOOR } from './flags.ts';
import { fixture } from './fixtureKit.ts';
import { CENTRAL, RIVERSIDE_STEPS } from './places.ts';

const opensFor = (flag: string): DoorDefinition => ({ conditions: [{ type: 'hasFlag', flag }] });

const door = (key: keyof typeof DOOR, name: string, failureText: string): WorldObjectDefinition => ({
  ...fixture({ id: `reception-door-${key}`, model: 'slidingDoor', name, examine: 'It opens one way, for people with the right stamp.', homes: ['civic', 'wet', 'garden', 'works', 'medical', 'camp', 'containment', 'office', 'transit'] }),
  door: opensFor(DOOR[key]),
  interactions: [{ verb: 'Go through', failureText, effects: [] }],
});

export const RECEPTION_OBJECTS: readonly WorldObjectDefinition[] = [
  door('yard', 'Garden door', 'Locked. Pym, the one with the towels, would like a word first.'),
  door('workshop', 'Workshop door', 'Locked. Tull wants to see you eat something you cooked.'),
  door('infirmary', 'Infirmary door', 'Locked. Bex wants to see you wearing what you made.'),
  door('range', 'Range door', 'Locked. Dr Osei wants to see you make a poultice.'),
  door('cashier', 'Cash office door', 'Locked. Sergeant Kade has not finished with you.'),
  door('records', 'Records door', 'Locked. Merrin wants to see you spend something and store something.'),
  door('boat', 'Boathouse door', 'Locked. Quince has the last form.'),
  fixture({
    id: 'reception-boat', model: 'meridianPier', name: 'The city boat', size: [3, 2], homes: ['transit', 'wet'],
    examine: 'Eight seats, nine straps and a sign that says NO RETURNS.', light: { color: '#ffb84a', radius: 5, intensity: 1 },
    interactions: [{
      verb: 'Board for Riverside',
      conditions: [{ type: 'hasFlag', flag: DOOR.boat }],
      failureText: 'The boatman wants to see a finished form.',
      effects: [{ type: 'teleport', districtId: CENTRAL, position: RIVERSIDE_STEPS }],
    }],
  }),
];
