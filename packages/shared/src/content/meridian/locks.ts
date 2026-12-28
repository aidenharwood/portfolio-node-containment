import type { PlaceLock } from '../../world/placeLocks.ts';
import { PASS } from './flags.ts';
import { CLINIC, FLOODLINE, SPILL, WORKS } from './places.ts';

const floor = (district: string, storey: number): string => `${district}-${storey}`;

const lock = (id: string, flag: string, refusal: string, places: readonly (readonly [districtId: string, areaId: string])[]): PlaceLock => ({
  id,
  refusal,
  conditions: [{ type: 'hasFlag', flag }],
  places: places.map(([districtId, areaId]) => ({ districtId, areaId })),
});

export const PLACE_LOCKS: readonly PlaceLock[] = [
  lock('relay-floors', PASS.relayFloors, 'Tove calls you back from the stairs. “Not without a reason, and I’ve heard all the ones I can write down.”', [
    [floor(FLOODLINE, 2), 'relay-21'],
    [floor(FLOODLINE, 3), 'relay-31'],
    [floor(FLOODLINE, 4), 'relay-41'],
  ]),
  lock('relay-complaints', PASS.complaints, 'A shutter is down across the stairs. COMPLAINTS BY APPOINTMENT. Tove, in the lobby, would know who makes the appointments.', [
    [floor(FLOODLINE, 5), 'relay-51'],
    [floor(FLOODLINE, 6), 'relay-61'],
  ]),
  lock('relay-roof', PASS.roof, 'The hatch has no handle and no hinges. It has a keyhole. You would need a very good reason and a very old key.', [[floor(FLOODLINE, 7), 'relay-71']]),
  lock('count-room', PASS.countRoom, 'Oda rings her bell from two floors down. “Members of the public need a query. A specific one.”', [['meridian-central-3', 'registry-count-room']]),
  lock('customs-holding', PASS.holding, 'Something large leans on the other side of the door. Pell only lets people up here who are good with dogs. Hask, in Bolt House, has one that needs help.', [[floor(FLOODLINE, 3), 'customs-31']]),
  lock('quayside-upper', PASS.quayside, 'Vines hold the stair door shut, quite gently. Mae, on Level 3, says it is only being protective.', [
    [floor(FLOODLINE, 4), 'quayside-41'],
    [floor(FLOODLINE, 5), 'quayside-51'],
  ]),
  lock('pump-tower', PASS.works, 'The stair door is too hot to touch. Emme, down in the boiler room, knows what is behind it.', [
    [floor(FLOODLINE, 3), 'pump-31'],
    [floor(FLOODLINE, 4), 'pump-41'],
    [floor(FLOODLINE, 5), 'pump-51'],
  ]),
  lock('stillwater', PASS.works, 'The lift wants a duty controller’s say-so. Emme, in the Pump Tower, is on good terms with the duty controller.', [[WORKS, 'threshold']]),
  lock('bunk-loft', PASS.bunkLoft, 'Ruun shakes his head. “Four up there, and the count’s still four. Let’s not make it five.”', [[floor(FLOODLINE, 2), 'cold-21']]),
  lock('sim-den', PASS.simDen, 'Quill has locked the den. He is at the bar if you want to talk him round.', [
    [floor(SPILL, 3), 'arcade-31'],
    [floor(SPILL, 4), 'arcade-41'],
  ]),
  lock('evictions', PASS.evictions, 'Notices are pasted over the door until there is no door left. You would need business with the bailiffs, and nobody has that by choice.', [
    [floor(SPILL, 4), 'slip-41'],
    [floor(SPILL, 5), 'slip-51'],
  ]),
  lock('c4', PASS.clinic, 'The ward lift is for customers, staff and people who can describe a stolen dream. Oriel, up on the rental ward, has one missing.', [[CLINIC, 'registry']]),
];
