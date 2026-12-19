import type { WorldObjectDefinition } from '../../world/entities.ts';
import { DRESSING_THEMES } from '../prefabs/types.ts';
import { spanAnchor } from './districts.ts';
import { liftObject } from './objects.ts';

import { CLEARANCE_GALLOWGLASS, CLEARANCE_INTAKE, CLEARANCE_NULL } from './clearance.ts';

export { CLEARANCE_GALLOWGLASS, CLEARANCE_INTAKE, CLEARANCE_NULL };

export const liftsFor = (anchor: typeof spanAnchor): readonly WorldObjectDefinition[] => [
  liftObject({ id: 'kestrel-lift-down', verb: 'Descend', where: 'The Undertow, B1', site: 'Bellwater Lock', districtId: 'kestrel-intake', position: anchor('kestrel-intake', 'arrival'), clearance: CLEARANCE_INTAKE }),
  liftObject({ id: 'kestrel-lift-up', verb: 'Ascend', where: 'the Pump House', site: 'Bellwater Lock', districtId: 'site-kestrel', position: anchor('site-kestrel', 'lift-arrival') }),
  liftObject({ id: 'gallowglass-lift-down', verb: 'Descend', where: 'the Gallowglass undercity', site: 'Site Gallowglass', districtId: 'gallowglass-undercity', position: anchor('gallowglass-undercity', 'arrival'), clearance: CLEARANCE_GALLOWGLASS }),
  liftObject({ id: 'gallowglass-lift-up', verb: 'Ascend', where: 'the Gallowglass headhouse', site: 'Site Gallowglass', districtId: 'site-gallowglass', position: anchor('site-gallowglass', 'lift-arrival') }),
  liftObject({ id: 'tallow-lift-down', verb: 'Descend', where: 'Tallow Holding, B1', site: 'Site Tallow', districtId: 'tallow-holding', position: anchor('tallow-holding', 'arrival') }),
  liftObject({ id: 'tallow-lift-up', verb: 'Ascend', where: 'the Tallow forward post', site: 'Site Tallow', districtId: 'site-tallow', position: anchor('site-tallow', 'lift-arrival') }),
  liftObject({ id: 'vesper-lift-down', verb: 'Descend', where: 'Vesper Deep, B1', site: 'Site Vesper', districtId: 'vesper-deep', position: anchor('vesper-deep', 'arrival') }),
  liftObject({ id: 'vesper-lift-up', verb: 'Ascend', where: 'the Vesper headhouse', site: 'Site Vesper', districtId: 'site-vesper', position: anchor('site-vesper', 'lift-arrival') }),
  liftObject({ id: 'null-lift-down', verb: 'Descend', where: 'Null Below', site: 'Site Null', districtId: 'null-below', position: anchor('null-below', 'arrival'), clearance: CLEARANCE_NULL }),
  liftObject({ id: 'null-lift-up', verb: 'Ascend', where: 'the Null headhouse', site: 'Site Null', districtId: 'site-null', position: anchor('site-null', 'lift-arrival') }),
];

export const SPAN_LIFTS = liftsFor(spanAnchor);

const relic = (id: string, name: string, examine: string, model: WorldObjectDefinition['model'], verb: string, text: string): WorldObjectDefinition => ({
  id,
  name,
  examine,
  model,
  blocksMovement: true,
  furnishing: { mount: 'free', homes: DRESSING_THEMES },
  interactions: [{ verb, effects: [{ type: 'notify', text }] }],
});

export const SPAN_RELICS: readonly WorldObjectDefinition[] = [
  relic('the-roster', 'The Roster', 'KST-000. A grey steel filing cabinet behind a pane of hard light. A drawer is open. The top file has your name on it, and a photograph taken tomorrow.', 'secureCell', 'Read the open file', 'The file is yours. Intake date: today. Previous intake: two years ago. Status: REISSUED.'),
  relic('brightly-reel', 'Brightly Reel', 'A reel of advert film, still warm, still running with no projector.', 'secureCell', 'Watch', 'Mr Brightly smiles out of the reel and says your name, correctly.'),
  relic('tallow-ledger', 'Casualty Ledger', 'The Tallow Holding casualty ledger, chained to a lab bench. Every page lists the same names, in a slightly different hand.', 'secureCell', 'Read', 'The last entry: COHORT RELEASED TO PARADE GROUND. Signed by Lt Osei, in a hand that is not hers.'),
  relic('vesper-cradle', 'The Cradle', 'A cradle of grown glass in the heart of Vesper Deep, big enough for something the size of a choir. It is empty, and still warm.', 'secureCell', 'Listen', 'The cradle hums the hymn the Precentor sings. It hums the next verse too, the one nobody has heard yet.'),
  relic('null-console', 'Review Console', 'A Directorate console built into precursor glass. The screen lists every person on the Span under the heading BREACHES.', 'secureCell', 'Read', 'You are on the list. You were added by Bellwater Lock, by Registrar Lune, on the day the Meridian came down.'),
];
