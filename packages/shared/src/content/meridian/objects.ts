import type { WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { completed } from '../catalog/dialogueKit.ts';
import { LOCKER_SERVICE } from '../catalog/services.ts';
import { fixture, read, trade } from './fixtureKit.ts';
import { BLOCK_TWELVE_GATE, BLOCK_TWELVE_LOBBY, CLOCKING_OFF, COMPLAINTS_GO_TO_SIX, DELICATES, FLOODLINE, HEADHOUSE, INTAKE, OUTFALL_LANDING, RETURN_TO_SENDER, RINSE_ROW_LANDING, THE_RIVER_COMES_IN, VACANT_POSSESSION, WORKS } from './places.ts';
import { constanceTo, during } from './questObjects.ts';

const BUILDINGS: readonly WorldObjectDefinition[] = [
  fixture({
    id: 'ration-terminal', model: 'rationScanner', name: 'Block 12 · Ration scanner', stands: 'open', size: [3, 3],
    examine: 'MCorp Water. Look directly into the lens. The camera follows you even with the power cut.',
    light: { color: '#ff1949', radius: 5, intensity: 1.35, flicker: true },
    interactions: [during('Scan ID', COMPLAINTS_GO_TO_SIX, 'stranger', 'MCORP WATER  //  BLOCK 12  //  Retinal scan accepted.', [{ type: 'notify', text: 'NO RECORD. The lens looks at you, and then past you, and then goes back to sleep. THERE IS NOBODY STANDING HERE.' }])],
  }),
  fixture({
    id: 'fl-clinic', model: 'traumaDesk', name: 'Trauma desk', size: [2, 1], homes: ['medical'],
    examine: 'MCorp will replace your organs on credit. The small print includes a repossession clause.',
    light: { color: '#18faff', radius: 7, intensity: 1.2 },
    interactions: [trade('med-kiosk')],
  }),
  fixture({
    id: 'rig-shop', model: 'rigCounter', name: 'Bo’s bench', size: [2, 1], homes: ['works', 'shop'],
    examine: 'An independent garage licensed for military prosthetics. Someone has painted over the MCorp logo.',
    light: { color: '#ff7526', radius: 7, intensity: 1.2 },
    interactions: [trade('rig-lab')],
  }),
  fixture({
    id: 'fl-eel', model: 'eelBar', name: 'Eel Express', stands: 'backed', size: [3, 2],
    examine: 'Uma’s self-service counter. The franchise number doubles as a biohazard permit.',
    light: { color: '#ff4835', radius: 5, intensity: 1.15 },
    interactions: [trade('eel-express')],
  }),
  fixture({
    id: 'fl-cup', model: 'cupBar', name: 'Night Cup', stands: 'backed', size: [3, 2],
    examine: 'An automatic noodle bar. The ticket printer keeps feeding a receipt for car zero back into the slot.',
    light: { color: '#ff9045', radius: 5, intensity: 1.1 },
    interactions: [trade('night-cup')],
  }),
  fixture({
    id: 'fl-bolt', model: 'boltBar', name: 'Bolt Exchange', stands: 'backed', size: [3, 2],
    examine: 'A magnetic hopper sorts scrap by weight. It has a separate price for anything that moves.',
    light: { color: '#26edff', radius: 5, intensity: 1.1 },
    interactions: [trade('bolt-exchange')],
  }),
  fixture({
    id: 'fl-wash', model: 'bigDrum', name: 'The big drum', size: [2, 2], homes: ['wet'],
    examine: 'WASH · MCorp industrial delousing. A wet coat hangs in mid-air behind the glass.',
    light: { color: '#ff438d', radius: 6, intensity: 1.15 },
    interactions: [
      during('Read the pillowcase', DELICATES, 'demands', 'There is a pillowcase stuck to the inside of the glass. It is none of your business yet.'),
      during('Start the drum', DELICATES, 'spin', 'It is not starting for just anybody.'),
    ],
  }),
  fixture({
    id: 'fl-patch', model: 'patchBooth', name: 'Patch Works', stands: 'backed', size: [3, 2],
    examine: 'An automatic unpicker. The green slot takes rag bundles instead of money.',
    light: { color: '#55fcb6', radius: 4, intensity: 1 },
    interactions: [trade('patch-counter')],
  }),
  fixture({
    id: 'fl-filter', model: 'filterTower', name: 'Membrane filter', size: [5, 5],
    examine: 'There is a wet handprint on the inside of the service window. The window is solid steel.',
  }),
  fixture({
    id: 'w1-airlock', model: 'stillwaterDescent', name: 'W1 inspection lift', size: [4, 2], homes: ['works'],
    examine: 'MCorp Water. An armed lift descends into a containment site the city map omits.',
    light: { color: '#ff2848', radius: 8, intensity: 1.4 },
    interactions: [{ verb: 'Descend into W1', effects: [{ type: 'teleport', districtId: WORKS, position: INTAKE }] }],
  }),
];

const INSIDE: readonly WorldObjectDefinition[] = [
  { ...fixture({ id: 'server-rack', model: 'serverRack', name: 'Billing rack', homes: ['works', 'office', 'lab'], examine: 'Every light is a household. A red one has just gone out.' }), furnishing: { mount: 'free', homes: ['works', 'office', 'lab'], inRows: true } },
  fixture({ id: 'roof-mast', model: 'uplinkMast', name: 'Uplink mast', size: [2, 2], homes: ['street', 'garden', 'works'], examine: 'Three dishes. Two point at the sky. One points straight down.', light: { color: '#ff3048', radius: 6, intensity: 0.9 } }),
  fixture({ id: 'water-tank', model: 'waterTank', name: 'Rooftop tank', size: [2, 2], homes: ['street', 'garden', 'works'], examine: 'MCorp fills it at three in the morning. The meter starts running at two.' }),
  { ...fixture({ id: 'capsule-bunk', model: 'capsuleBunk', name: 'Sleeping capsules', size: [2, 1], homes: ['home'], examine: 'Two berths, one curtain and a card slot. The pillow is still warm.' }), furnishing: { mount: 'backed', homes: ['home'], inRows: true } },
  { ...fixture({ id: 'turnstile', model: 'turnstile', name: 'Turnstile', homes: ['civic', 'works'], examine: 'It counts people in and people out. The totals have not matched since spring.' }), furnishing: { mount: 'free', homes: ['civic', 'works'], inRows: true } },
  fixture({ id: 'boiler', model: 'boiler', name: 'Steam boiler', size: [2, 2], homes: ['wet', 'works'], examine: 'Hot enough to scald paint. Something inside is humming in tune.', light: { color: '#ff8a3a', radius: 4, intensity: 0.8, flicker: true } }),
  fixture({ id: 'watching-eye', model: 'watchingEye', name: 'The C4 eye', size: [4, 1], homes: ['street', 'garden', 'works'], examine: 'It never blinks. The staff take turns to check.', light: { color: '#63ffb0', radius: 7, intensity: 1.1 } }),
  fixture({ id: 'pigeon-loft', model: 'pigeonLoft', name: 'Relay loft', size: [2, 1], homes: ['street', 'garden'], examine: 'Relay pigeons nest here. Each one carries a chip somebody else is looking for.' }),
];

const directory = (id: string, model: WorldObjectModel): WorldObjectDefinition => fixture({ id, model, name: 'Transit directory', examine: 'The airlock is blinking red.' });

const STREET: readonly WorldObjectDefinition[] = [
  fixture({
    id: 'b12-weld', model: 'liftCabin', name: 'Welded lift', size: [2, 2], homes: ['home'],
    examine: 'A bead of weld runs all the way round the doors. It is still warm.',
    light: { color: '#ff3d5a', radius: 3, intensity: 0.7, flicker: true },
    interactions: [
      read('Somewhere below, somebody presses the button for this floor. Again. Again.', 'Listen'),
      {
        verb: 'Ride down',
        conditions: [completed(VACANT_POSSESSION)],
        failureText: 'The doors are welded, and there is no car behind them. The old one is out on the roof.',
        effects: [{ type: 'teleport', districtId: FLOODLINE, position: BLOCK_TWELVE_LOBBY }],
      },
    ],
  }),
  fixture({
    id: 'relay-ledger', model: 'ledgerDesk', name: 'Rent ledger', size: [2, 1], homes: ['office'],
    examine: 'Every lease in New Meridian, payment by payment. One page is damp.',
    light: { color: '#63ffd1', radius: 3, intensity: 0.7 },
    interactions: [read('Names down the left, money down the right. On some lines the money stops and only the name goes on. Below that, the line is clear.')],
  }),
  fixture({
    id: 'b12-bed', model: 'bed', name: 'Made bed', homes: ['home'],
    examine: 'Made up with clean sheets, for nobody in particular.',
    interactions: [{
      verb: 'Rest',
      conditions: [completed(VACANT_POSSESSION)],
      failureText: 'The bed is made and the room is empty, and it is not yours. Odile, in the lobby, says it is not anybody’s.',
      effects: [{ type: 'restoreIntegrity' }, { type: 'notify', text: 'You sleep for eleven minutes, in your own bed, and nobody wants anything.' }],
    }],
  }),
  fixture({
    id: 'b12-lease', model: 'filingCabinet', name: 'Lease drawer', homes: ['home', 'office'],
    examine: 'One drawer, one brass label. UNIT 13.',
    interactions: [{ verb: 'Read the lease', conditions: [completed(VACANT_POSSESSION)], failureText: 'The drawer is empty. Unit 13 has never had a tenant.', effects: [{ type: 'notify', text: 'UNIT 13. TENANT: you, in Odile’s handwriting. RENT: a line, drawn neatly through the box. GUARANTOR: not needed.' }] }],
  }),
  fixture({ id: 'fl-rack', model: 'dryingRack', name: 'Apron rail', stands: 'open', size: [4, 1], examine: 'Each apron has a tag with a name and a decontamination date.' }),
  fixture({
    id: 'fl-horn', model: 'callBox', name: 'Riverbus call box', stands: 'backed',
    examine: 'A four-track recording of the last shift before the voice locks went on.',
    light: { color: '#ffaf2a', radius: 3, intensity: 1.15 },
    interactions: [
      read('A crackle, and then forty deckhands, a long time ago. “Midnight’s a boat with nobody rowing.” A bell rings twelve times. Click.', 'Replay'),
      {
        verb: 'Join in',
        conditions: [completed(THE_RIVER_COMES_IN)],
        failureText: 'You do not know the rest of the words. Lio, on Exchange Square, used to.',
        effects: [{ type: 'notify', text: '“Lamps on the water, all in a row.” The loudspeaker comes in on the second line. On the third, so does the river.' }],
      },
    ],
  }),
  fixture({
    id: 'fl-lint', model: 'lintTrap', name: 'Overflow trap',
    examine: 'Every lost pocket on the west bank drains here.',
    interactions: [
      {
        verb: 'Fish out',
        oncePerCharacter: true,
        effects: [
          { type: 'giveItem', itemId: 'rag-bundle', count: 3 },
          { type: 'notify', text: 'Three bundles of clean cloth and a tiny sock still kicking. You put the sock back. PATCH trades for rag bundles.' },
        ],
        alreadyUsedText: 'A very small foot kicks the underside of the grate.',
      },
    ],
  }),
  fixture({ id: 'fl-bike', model: 'magBike', name: 'Courier bike', size: [2, 1], examine: 'A stripped induction bike. The ignition still wants a thumbprint.' }),
  fixture({ id: 'fl-guide', model: 'signalLamp', name: 'Streetlight', examine: 'The municipal colour code for potable water.', light: { color: '#24eaff', radius: 4, intensity: 0.85 } }),
  fixture({
    id: 'fl-vend', model: 'doseVend', name: 'Dose dispenser', stands: 'backed',
    examine: 'A sealed dose drops into the tray with a small, very human sigh.',
    light: { color: '#ff2caa', radius: 4, intensity: 1 },
    interactions: [trade('dose-bank')],
  }),
  fixture({
    id: 'dead-phone', model: 'hotline', name: 'Disconnected hotline', stands: 'backed',
    examine: 'Someone is breathing on the other end of a severed cable.',
    light: { color: '#ffc03a', radius: 3, intensity: 1, flicker: true },
    interactions: [during('Answer', COMPLAINTS_GO_TO_SIX, 'phone', '“Your emergency call was received tomorrow. Please remain submerged.”')],
  }),
  fixture({ id: 'fl-waste', model: 'effluent', name: 'Biohazard drums', examine: 'MCorp Water. Keep at least five metres away from drinking water.' }),
  fixture({ id: 'fl-gate', model: 'isolationGate', name: 'Quarantine barrier', stands: 'closes', size: [3, 1], examine: 'Two red bars mean a breach is in progress.' }),
  directory('waypost', 'meridianSign'),
  directory('waypost-north', 'meridianSignTurned'),
  fixture({
    id: 'ferry', model: 'meridianPier', name: 'Riverbus · Outfall', stands: 'open', size: [3, 2],
    examine: 'An automatic ferry with a strap for every passenger and one extra. It crosses to the Outfall on the east bank.',
    interactions: [{ verb: 'Ride to the Outfall', effects: [{ type: 'teleport', districtId: FLOODLINE, position: OUTFALL_LANDING }] }, constanceTo('riverside')],
  }),
  fixture({
    id: 'ferry-east', model: 'meridianPier', name: 'Riverbus · Rinse Row', stands: 'open', size: [3, 2],
    examine: 'An automatic ferry with a strap for every passenger and one extra. It crosses to Rinse Row on the west bank.',
    interactions: [{ verb: 'Ride to Rinse Row', effects: [{ type: 'teleport', districtId: FLOODLINE, position: RINSE_ROW_LANDING }] }, constanceTo('riverside')],
  }),
  fixture({
    id: 'scald-sample', model: 'stillwaterCase', name: 'Abandoned sample case',
    examine: 'MCorp Water. For disposal downstream of Block 12.',
    interactions: [
      {
        verb: 'Unseal',
        oncePerCharacter: true,
        effects: [
          { type: 'giveItem', itemId: 'smoked-eel' },
          { type: 'notify', text: 'A field ration and a transit slip. “Sample 13. Do not decant. Do not answer it.”' },
        ],
        alreadyUsedText: 'The packaging is wet on the inside.',
      },
    ],
  }),
];

const valve = (id: string, name: string, examine: string, opened: string): WorldObjectDefinition =>
  fixture({
    id, model: 'meridianValve', name, examine,
    interactions: [
      {
        verb: 'Open',
        conditions: [{ type: 'questActive', questId: CLOCKING_OFF, stepId: 'valves' }],
        failureText: 'The wheel was shut from this side, by hand, by somebody in a hurry. It will not move for you.',
        effects: [{ type: 'notify', text: opened }],
      },
    ],
  });

const pipeCar = (id: string, name: string, position: typeof BLOCK_TWELVE_GATE): WorldObjectDefinition =>
  fixture({
    id, model: 'meridianHatch', name: `Inspection line to ${name}`,
    examine: 'A little pipe car for a single meter reader. The seat is still warm.',
    interactions: [
      {
        verb: `Ride to ${name}`,
        conditions: [completed(RETURN_TO_SENDER)],
        failureText: 'For parcels only. Ivo, at Dispatch, has the key.',
        effects: [{ type: 'teleport', districtId: FLOODLINE, position }],
      },
    ],
  });

const WATERWORKS: readonly WorldObjectDefinition[] = [
  fixture({
    id: 'w1-seal', model: 'stillwaterVault', name: 'W1 pressure vessel', size: [5, 4],
    examine: 'A glass tank with a drawer in the base. Every sound in the room arrives here a second early.',
    light: { color: '#ff174b', radius: 6, intensity: 1.5 },
    interactions: [
      during('Sound the whistle', CLOCKING_OFF, 'sound', 'A very small tide rolls up the inside of the glass, and down again.'),
      during('Open the drawer', VACANT_POSSESSION, 'first-lease', 'There is a drawer under the glass, marked 1. It is shut, and it would like to stay shut.'),
    ],
  }),
  valve('w1-west', 'West valve', 'There are handprints in the rust, eighty years old, all of them pushing.', 'The west valve turns. Somewhere behind the wall a man says, “About time.”'),
  valve('w1-east', 'East valve', 'Four sets of initials are scratched into the wheel, and a tally of hours.', 'The east valve turns. Steam goes past you, in step, like people leaving a room.'),
  fixture({
    id: 'w1-exit', model: 'stillwaterLift', name: 'Surface lift', size: [4, 2],
    examine: 'Emergency return to the W1 airlock.',
    interactions: [{ verb: 'Ascend to Floodline', effects: [{ type: 'teleport', districtId: FLOODLINE, position: HEADHOUSE }] }],
  }),
  pipeCar('service-line', 'W1', HEADHOUSE),
  pipeCar('return-line', 'Floodline', BLOCK_TWELVE_GATE),
  fixture({ id: 'w1-pylon', model: 'stillwaterPylon', name: 'Pressure gauge', stands: 'closes', examine: 'The needle twitches in time with your pulse.', light: { color: '#ff2459', radius: 4, intensity: 0.9, flicker: true } }),
  fixture({ id: 'w1-rack', model: 'stillwaterRack', name: 'Meter bank', homes: ['street', 'works'], examine: 'Twelve occupied units and thirteen active leases.' }),
  fixture({ id: 'w1-case', model: 'stillwaterCase', name: 'Water sample', examine: 'The label says tap water. There is a tiny tide going in and out.' }),
  fixture({ id: 'w1-strip', model: 'stillwaterStrip', name: 'Path light', examine: 'A strip of light on the lip of the reservoir.', light: { color: '#33eaff', radius: 3, intensity: 0.62 } }),
];

const WORKBENCHES: readonly WorldObjectDefinition[] = [
  fixture({ id: 'w1-press', model: 'stillwaterPress', name: 'Fabricator', stands: 'backed', homes: ['street', 'works', 'shop'], examine: 'A servo press extrudes field equipment from reclaimed plating.', interactions: [{ verb: 'Assemble', effects: [{ type: 'openCrafting', station: 'fabricator' }] }] }),
  fixture({ id: 'w1-furnace', model: 'stillwaterFurnace', name: 'Refinery', stands: 'backed', homes: ['street', 'works', 'shop'], examine: 'An induction coil inside a ceramic blast shield.', interactions: [{ verb: 'Refine', effects: [{ type: 'openCrafting', station: 'refinery' }] }] }),
  fixture({ id: 'w1-synth', model: 'stillwaterSynth', name: 'Synthesiser', stands: 'backed', homes: ['street', 'works', 'shop'], examine: 'A sterile mixing chamber with a single-use hypodermic feed.', interactions: [{ verb: 'Synthesise', effects: [{ type: 'openCrafting', station: 'synthesiser' }] }] }),
  fixture({ id: 'w1-oven', model: 'stillwaterOven', name: 'Field cooker', stands: 'backed', homes: ['street', 'home', 'canteen', 'shop'], examine: 'A compact flash smoker in a shielded housing.', interactions: [{ verb: 'Cook', effects: [{ type: 'openCrafting', station: 'cooker' }] }] }),
  fixture({ id: 'home-cooker', model: 'stillwaterOven', name: 'Cooker', stands: 'backed', homes: ['home', 'shop'], examine: 'Somebody else’s supper. It has been on low for an hour.' }),
  fixture({ id: 'w1-locker', model: 'stillwaterLocker', name: 'Storage locker', examine: 'Your credentials work at every MCorp locker.', interactions: LOCKER_SERVICE }),
];

export const FLOODLINE_OBJECTS: readonly WorldObjectDefinition[] = [...BUILDINGS, ...INSIDE, ...STREET, ...WATERWORKS, ...WORKBENCHES];

export const FLOODLINE_SIGNATURES = ['w1-strip', 'ration-terminal', 'waypost', 'waypost-north', 'fl-gate'] as const;
