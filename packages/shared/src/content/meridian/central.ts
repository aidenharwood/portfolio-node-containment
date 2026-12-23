import type { WorldObjectDefinition } from '../../world/entities.ts';
import { completed } from '../catalog/dialogueKit.ts';
import { EXCHANGE_SERVICE } from '../catalog/services.ts';
import { fixture, read } from './fixtureKit.ts';
import { UNIT_THIRTEEN } from './places.ts';

export const CENTRAL_OBJECTS: readonly WorldObjectDefinition[] = [
  {
    ...fixture({
      id: 'tally', model: 'tally', name: 'The Tally', size: [7, 1],
      examine: 'A gate with a board on top. Walk under it and you have been counted. MCorp calls it a public service.',
      light: { color: '#ffb84a', radius: 10, intensity: 1.1 },
      interactions: [
        read('412,012 TENANTS  //  412,013 TENANTS. The last digit cannot make up its mind. It only settles when you look away.', 'Read the count'),
        {
          verb: 'Count again',
          conditions: [completed(UNIT_THIRTEEN)],
          failureText: 'The last digit flickers. Fenn raps on the glass and it flickers back.',
          effects: [{ type: 'notify', text: '412,012 TENANTS. Correct, for now. The lamp behind the other number is still warm.' }],
        },
      ],
    }),
    blocksMovement: false,
  },
  fixture({
    id: 'exchange-desk', model: 'exchangeDesk', name: 'Exchange desk', size: [3, 2],
    examine: 'Three windows, one queue and a price board. Post an order and somebody you will never meet fills it.', homes: ['civic', 'office'],
    light: { color: '#ffc46a', radius: 5, intensity: 0.9 },
    interactions: EXCHANGE_SERVICE,
  }),
  fixture({
    id: 'exchange-post', model: 'exchangePost', name: 'Exchange terminal', homes: ['civic', 'office'],
    examine: 'The same exchange as the desks, without the conversation. Whatever sold waits in the tray.',
    interactions: EXCHANGE_SERVICE,
  }),
  fixture({
    id: 'city-guide', model: 'holoBillboard', name: 'City guide', light: { color: '#8ad8ff', radius: 4, intensity: 0.7 },
    examine: 'A projected map of the city. Your own dot is there. So is another one, a little way behind it.',
    interactions: [read('EXCHANGE SQUARE · Along the north side, left to right: Contract House for work, Deposit House for lockers, the Exchange, then Perl’s for kit. Food lane west, tables east, river south. Station up the Walk, with the Registry and the Commons workshops either side of it.')],
  }),
  fixture({
    id: 'vault-door', model: 'vaultDoor', name: 'Vault door', size: [4, 1], homes: ['civic', 'office'],
    examine: 'Two feet of steel. Every locker in the city opens onto whatever is behind it.',
    light: { color: '#ffc46a', radius: 5, intensity: 0.8 },
    interactions: [read('The wheel turns a little, by itself, and turns back. Something on the far side is keeping count too.', 'Listen')],
  }),
  fixture({ id: 'arcade-post', model: 'arcadePost', name: 'Column', examine: 'It holds the gallery up. The lamp in it is older than the gallery.' }),
  fixture({ id: 'square-tree', model: 'squareTree', name: 'Street tree', stands: 'row', examine: 'A real one. There is a number on the planter and a fine for touching the leaves.' }),
  { ...fixture({ id: 'cafe-table', model: 'cafeTable', name: 'Table', examine: 'Two cups, one still warm. Somebody has only just gone.' }), furnishing: { mount: 'free', homes: ['street', 'canteen'], surface: true, stands: 'open' } },
  fixture({
    id: 'registry-ledger', model: 'wardRegister', name: 'Register of persons', size: [2, 1], homes: ['office', 'civic', 'archive'],
    examine: 'The big one. If your name is not in here, neither are you.',
    light: { color: '#63ffd1', radius: 3, intensity: 0.7 },
    interactions: [read('Block 12, Unit 13. Two entries, same name, same hand. One is marked ARRIVED. The other is marked HOME.')],
  }),
];

export const CENTRAL_SIGNATURES = ['tally', 'exchange-desk', 'vault-door', 'city-guide'] as const;
