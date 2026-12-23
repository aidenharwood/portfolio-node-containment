import type { WorldObjectDefinition } from '../../world/entities.ts';
import { completed } from '../catalog/dialogueKit.ts';
import { EXCHANGE_SERVICE } from '../catalog/services.ts';
import { fixture, read } from './fixtureKit.ts';
import { UNIT_THIRTEEN } from './places.ts';

export const CENTRAL_OBJECTS: readonly WorldObjectDefinition[] = [
  fixture({
    id: 'tally', model: 'tally', name: 'The Tally', size: [9, 2],
    examine: 'A camera watches the crossing, and the board counts whoever walks into its frame. MCorp calls it a public service.',
    light: { color: '#ffb84a', radius: 11, intensity: 1.3 },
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
  fixture({
    id: 'exchange-desk', model: 'exchangeDesk', name: 'Exchange desk', size: [3, 2],
    examine: 'Three windows, one queue and a price board. Post an order and somebody you will never meet fills it.',
    light: { color: '#ffc46a', radius: 5, intensity: 0.9 },
    interactions: EXCHANGE_SERVICE,
  }),
  fixture({
    id: 'exchange-post', model: 'exchangePost', name: 'Exchange terminal',
    examine: 'The same exchange as the desks, without the conversation. Whatever sold waits in the tray.',
    interactions: EXCHANGE_SERVICE,
  }),
  fixture({
    id: 'city-guide', model: 'holoBillboard', name: 'City guide', light: { color: '#8ad8ff', radius: 4, intensity: 0.7 },
    examine: 'A projected map of the city. Your own dot is there. So is another one, a little way behind it.',
    interactions: [read('EXCHANGE SQUARE · Lockers, exchange and contracts, all round the crossing. Station north. Registry north-west. Workbenches north-east in the Commons. Food south-east at the Long Table. West to the Spill, east to Floodline.')],
  }),
  fixture({
    id: 'registry-ledger', model: 'wardRegister', name: 'Register of persons', size: [2, 1], homes: ['office', 'civic', 'archive'],
    examine: 'The big one. If your name is not in here, neither are you.',
    light: { color: '#63ffd1', radius: 3, intensity: 0.7 },
    interactions: [read('Block 12, Unit 13. Two entries, same name, same hand. One is marked ARRIVED. The other is marked HOME.')],
  }),
];

export const CENTRAL_SIGNATURES = ['tally', 'exchange-desk', 'city-guide'] as const;
