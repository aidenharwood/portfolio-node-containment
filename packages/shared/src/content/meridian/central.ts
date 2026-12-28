import type { WorldObjectDefinition } from '../../world/entities.ts';
import { EXCHANGE_SERVICE } from '../catalog/services.ts';
import { fixture, read } from './fixtureKit.ts';
import { VACANT_POSSESSION } from './places.ts';
import { during } from './questObjects.ts';

export const CENTRAL_OBJECTS: readonly WorldObjectDefinition[] = [
  {
    ...fixture({
      id: 'tally', model: 'tally', name: 'The Tally', size: [7, 1],
      examine: 'A gate with a board on top. Walk under it and you have been counted. MCorp calls it a public service.',
      light: { color: '#ffb84a', radius: 10, intensity: 1.1 },
      interactions: [
        during('Read the board', VACANT_POSSESSION, 'notice', '412,012 TENANTS. The last digit cannot make up its mind. It only settles when you look away.'),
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
  }),
  fixture({
    id: 'vault-door', model: 'vaultDoor', name: 'Vault door', size: [4, 1], homes: ['civic', 'office'],
    examine: 'Two feet of steel. Every locker in the city opens onto whatever is behind it.',
    light: { color: '#ffc46a', radius: 5, intensity: 0.8 },
  }),
  fixture({ id: 'arcade-post', model: 'arcadePost', name: 'Column', examine: 'It holds the gallery up. The lamp in it is older than the gallery.' }),
  fixture({ id: 'square-tree', model: 'squareTree', name: 'Street tree', stands: 'row', examine: 'A real one. There is a number on the planter and a fine for touching the leaves.' }),
  { ...fixture({ id: 'cafe-table', model: 'cafeTable', name: 'Table', examine: 'Two cups, one still warm. Somebody has only just gone.' }), furnishing: { mount: 'free', homes: ['street', 'canteen'], surface: true, stands: 'open' } },
  fixture({
    id: 'registry-ledger', model: 'ledgerDesk', name: 'Register of persons', size: [2, 1], homes: ['office', 'civic', 'archive'],
    examine: 'The big one. If your name is not in here, neither are you.',
    light: { color: '#63ffd1', radius: 3, intensity: 0.7 },
    interactions: [read('Everybody in New Meridian, in ink. Here and there the paper is thinner than it ought to be.')],
  }),
];

export const CENTRAL_SIGNATURES = ['tally', 'exchange-desk', 'vault-door', 'city-guide'] as const;
