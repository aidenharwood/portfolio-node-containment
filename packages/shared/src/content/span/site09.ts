import { CITY_START } from './calder.ts';
import { FACILITY_OBJECTS } from './facility.ts';
import type { ItemDefinition } from '../../gear/items.ts';
import type { CreatureDefinition } from '../../combat/creatures.ts';
import type { WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { active } from '../catalog/dialogueKit.ts';
import { TUTORIAL_QUEST_ID } from './quests/intake.ts';
import type { TilePoint } from '../../world/geometry.ts';

type Piece = [WorldObjectModel, string, string, string, number?, number?];
const pieces: Piece[] = [
  ['site09Vault','vault','Containment Cell 09','SUBJECT 09-A. Do not acknowledge gestures from the other side of the glass.',5,4],
  ['site09Reader','reader','Biometric scanner','A fingerprint reader. The glass is warm on the wrong side.'],
  ['site09Lift','lift','Surface lift','Surface access to Calder Central. Trams and harbour connections above.',4,2],
  ['site09Armoury','armoury','Armoury','Smart weapons on magnetic clamps. One clamp is empty.',5,3],
  ['site09Rations','rations','Night shift canteen','The food printer is still taking orders from a shift that ended two years ago.',4,3],
  ['site09Pylon','pylon','Suppression mast','A pressure wave knocks against your teeth every time the red light pulses.'],
  ['site09Rack','rack','Memory stack','Cold storage for the last thirty seconds of every operative’s life.'],
  ['site09Case','case','Evidence case','A sealed carbon case. The impact tag on the inside has turned red.'],
  ['site09Strip','strip','Path light','Emergency power. Follow the cyan strips to a clean sector.'],
  ['site09Cable','cable','Optical trunk','Two identical pulses run in opposite directions.'],
];
const fittings: [WorldObjectModel, string, string, string, string][] = [
  ['site09Spool','spool','Induction winding','Reclaim copper wire from the turbine coils.','cable-drum'],
  ['site09Shaft','shaft','Filter winch','Raise silt iron from the coolant bed.','dredge-spot'],
  ['site09Fibre','fibre','Filament bed','Long reeds growing between electrodes.','reed-bed'],
  ['site09Leak','leak','Condensate leak','A deep trace caught in the cold trap.','culvert-trace'],
  ['site09Press','press','Fabricator','A servo press extrudes field equipment from reclaimed plating.','ward-fabricator'],
  ['site09Furnace','furnace','Refinery','An induction coil inside a ceramic blast shield.','ward-refinery'],
  ['site09Synth','synth','Synthesiser','A sterile mixing chamber with a single-use hypodermic feed.','ward-synthesiser'],
  ['site09Oven','oven','Field cooker','A compact flash smoker in a shielded housing.','ward-cooker'],
  ['site09Locker','locker','Storage locker','Your credentials work at every Directorate locker.','storage-locker'],
  ['site09Orders','orders','Contract terminal','Incident reports and open bounties from the surface.','contract-board'],
  ['site09Culture','culture','Hydroponic tray','A ration crop grown under ultraviolet lamps.','allotment-bed'],
  ['site09Residue','residue','Trace leak','Dust curls up out of the breach in the floor.','faint-trace'],
  ['site09Drone','drone','Wrecked drone','A maintenance unit crushed from the inside. Salvageable.','scrap-pile'],
];

export function site09Kit(kit: readonly WorldObjectDefinition[], port: TilePoint, arrival: TilePoint): WorldObjectDefinition[] {
  const extra = pieces.map(([model,key,name,examine,width=1,height=1]): WorldObjectDefinition => ({
    id: 's09-' + key, model, name, examine, blocksMovement: key !== 'cable', footprint: { width, height },
    interactions: [], furnishing: { mount: 'free', homes: ['street'] },
  }));
  for (const [model,key,name,examine,source] of fittings) {
    const definition = kit.find(obj => obj.id === source);
    if (!definition) throw new Error('Unknown Site 09 workstation ' + source);
    extra.push({ id: 's09-' + key, model, name, examine, blocksMovement: true, interactions: definition.interactions, furnishing: { mount: 'free', homes: ['street'] } });
  }
  extra.push({id:'calder-harbour', name:'Harbour lift', model:'site09Lift', footprint:{width:4,height:2}, blocksMovement:true,
    furnishing:{mount:'free',homes:['street']}, examine:'Direct access to the listening post aboard Tug 41.',
    interactions:[{verb:'Go to Bellwater Lock', effects:[{type:'teleport',districtId:'site-kestrel',position:port}]}]});
  return [...kit, ...extra, ...FACILITY_OBJECTS].map(obj => {
    switch (obj.id) {
      case 's09-reader': return { ...obj, light: { color: '#24ddff', radius: 3, intensity: 0.8 },
        interactions: [{ verb: 'Scan', oncePerCharacter: true,
          alreadyUsedText: 'Two matching pulses. One is a beat ahead of yours.',
          effects: [{ type: 'notify', text: 'IDENTITY COLLISION  •  Two live matches. One at the scanner. One inside Cell 09.' }] }] };
      case 's09-vault': return { ...obj, light: { color: '#ff174b', radius: 6, intensity: 1.5 },
        interactions: [{ verb: 'Seal', oncePerCharacter: true, conditions: [active(TUTORIAL_QUEST_ID, 'whistle')],
          failureText: 'A doctor must authorise a lockdown. Check in with Dr Nia at the scanner.',
          alreadyUsedText: 'Seal intact. Something is tapping on the glass in time with your pulse.',
          effects: [{ type: 'notify', text: 'Maglocks engaged. The thing inside mouths your name. Four movement alerts appear in Isolation.' }] }] };
      case 's09-pylon': return { ...obj, light: { color: '#ff2459', radius: 4, intensity: 0.9, flicker:true } };
      case 's09-strip': return { ...obj, light: { color: '#33eaff', radius: 3, intensity: 0.62 } };
      case 's09-lift': return { ...obj, interactions: [{ verb: 'Ascend to Calder Central', effects: [{ type: 'teleport', districtId: 'calder-central', position: CITY_START }] }] };
      case 'tug-radio': return { ...obj, name: 'Site 09 uplink', examine: 'A concealed lift switch disguised as a ship’s radio.',
        interactions: [{ verb: 'Descend to Site 09', effects: [{ type: 'teleport', districtId: 'site-09', position: arrival }] }] };
      default: return obj;
    }
  });
}

// Stable creature IDs retain study records, drops and combat tuning.
export function breachLife(c: CreatureDefinition): CreatureDefinition {
  switch (c.id) {
    case 'training-drone': return { ...c, model: 'needleTurret', name: 'Needle Turret', examine: 'Autonomous perimeter gun. Its optics cannot track a target at arm’s length.' };
    case 'echo-decoy': return { ...c, model: 'staticVeil', name: 'Static Veil', examine: 'A face in the noise between two security feeds. A coil dart interrupts the signal.' };
    case 'plated-drone': return { ...c, model: 'riotFrame', name: 'Riot Frame', examine: 'A powered restraint suit with no operator. A psi focus can reach the nervous tissue inside.' };
    case 'sim-wisp': return { ...c, model: 'redaction', name: 'Redaction', designation: 'S09-114', examine: 'A moving gap in the footage. Your vital signs disappear when it blinks.',
      containment: { ...c.containment!, procedures: 'Reduce its integrity, then seal the exposed eye in an opaque vessel. Never review the recording alone.' } };
    default: return c;
  }
}

const siteIssue: Readonly<Record<string,string>> = {
  'scrap-shock-baton': 'An insulated stun rod with twin capacitor rails. Site 09 issue.',
  'scrap-coil-pistol': 'Three induction rings accelerate a tungsten dart through the muzzle.',
  'scrap-psi-focus': 'A neural loop housing an isolated fragment of anomalous tissue.',
  'scrap-carapace': 'Segmented trauma plates with a live biometric display over the sternum.',
  'scrap-gauntlets': 'Shielded gloves with a hard disconnect for the neural bus.',
};

export function siteGear(item: ItemDefinition): ItemDefinition {
  const examine = siteIssue[item.id];
  if (!examine || !item.equipment) return item;
  const primary = '#394764', secondary = '#131c30';
  const visual = { ...item.equipment.visual, primary, secondary, emissive: '#46e7ff', siteIssue: true };
  return { ...item, examine, iconColors: [primary,secondary], equipment: { ...item.equipment, visual } };
}
