import type { ItemDefinition } from '../../gear/items.ts';
import type { CreatureDefinition } from '../../combat/creatures.ts';
import type { WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import type { TilePoint } from '../../world/geometry.ts';

type Piece = [WorldObjectModel, string, string, string, number?, number?];
const pieces: Piece[] = [
  ['shoalBeacon','beacon','The Daystar','A lighthouse with a second, inverted gallery under the water.',5,5],
  ['shoalLens','lens','Sun lens','A brass gimbal holds a disk of sea glass. Its shadow falls towards the sun.'],
  ['shoalSkiff','skiff','Quay skiff','On the transom, in flaking gold leaf, a promise to bring everyone home.',3,2],
  ['shoalLoft','loft','The Rigging Loft','Copper scales on a roof built like the hull of a boat.',5,4],
  ['shoalAwning','awning','Sail market','Stripes of sailcloth stitched together from different wrecks.',3,2],
  ['shoalBanner','banner','Watch pennant','A white sun on vermilion. A keeper is on duty.'],
  ['shoalPine','pine','Salt pine','The whole crown leans away from the channel.'],
  ['shoalShale','shale','Basalt','A shelf of black stone thick with orange lichen.'],
  ['shoalLight','light','Pilot flame','A pocket of morning in a bottle of green glass.'],
  ['shoalGull','gull','Boot gull','Watches the laces of passing boots with professional interest.'],
];
const fittings: [WorldObjectModel, string, string, string, string][] = [
  ['shoalPress','press','Rigger’s press','A pedal closes the brass jaws of this fabricator.','ward-fabricator'],
  ['shoalKiln','kiln','Shell kiln','The refinery runs on sun-heated salt.','ward-refinery'],
  ['shoalStill','still','Glass still','A synthesiser with a cooling coil full of seawater.','ward-synthesiser'],
  ['shoalKettle','kettle','Smoke pot','A squat iron cooker full of applewood chips.','ward-cooker'],
  ['shoalChest','chest','Sea chest','All the lockers on the coast share one bottom.','storage-locker'],
  ['shoalOrders','orders','Watch orders','Contracts from both sides of the channel.','contract-board'],
  ['shoalFlower','flower','Salt greens','Salty leaves with a sharp medicinal smell.','allotment-bed'],
  ['shoalSpring','spring','Tide glass','Blue crystals trail a faint trace of dust.','faint-trace'],
  ['shoalWreck','wreck','Broken capstan','A rich seam of salvage under the barnacles.','scrap-pile'],
];

export function shoalKit(kit: readonly WorldObjectDefinition[], port: TilePoint, arrival: TilePoint): WorldObjectDefinition[] {
  const extra = pieces.map(([model,key,name,examine,width=1,height=1]): WorldObjectDefinition => ({
    id: 'shoal-' + key, model, name, examine, blocksMovement: key !== 'gull', footprint: { width, height },
    interactions: [], furnishing: { mount: 'free', homes: ['street'] },
  }));
  for (const [model,key,name,examine,source] of fittings) {
    const definition = kit.find(obj => obj.id === source);
    if (!definition) throw new Error('Unknown shoal workstation ' + source);
    extra.push({ id: 'shoal-' + key, model, name, examine, blocksMovement: true, interactions: definition.interactions, furnishing: { mount: 'free', homes: ['street'] } });
  }
  return [...kit, ...extra].map(obj => {
    switch (obj.id) {
      case 'shoal-lens': return { ...obj, light: { color: '#ffb646', radius: 3, intensity: 0.65 },
        interactions: [{ verb: 'Align', effects: [{ type: 'notify', text: 'The lens throws a sliver of sunlight through the tower. A second light blinks under the reef.' }] }] };
      case 'shoal-beacon': return { ...obj, modelScale: 1.7, light: { color: '#ffd582', radius: 6, intensity: 0.7 },
        interactions: [{ verb: 'Signal', effects: [{ type: 'notify', text: 'You open the shutters. Far out in the channel a skiff answers with three flashes.' }] }] };
      case 'shoal-loft': return { ...obj, modelScale: 2 };
      case 'shoal-light': return { ...obj, light: { color: '#ffbc5e', radius: 3, intensity: 0.42 } };
      case 'shoal-skiff': return { ...obj, interactions: [{ verb: 'Sail to Bellwater Lock', effects: [{ type: 'teleport', districtId: 'site-kestrel', position: port }] }] };
      case 'tug-radio': return { ...obj, name: 'Shoal ferry radio', examine: 'The keeper offers free passage to Ember Shoal.',
        interactions: [{ verb: 'Sail to Ember Shoal', effects: [{ type: 'teleport', districtId: 'ember-shoal', position: arrival }] }] };
      default: return obj;
    }
  });
}

// The reef and the mainland training pens share study records, drops and
// combat tuning. Only the Breakwater bestiary has the marine species.
export function reefLife(c: CreatureDefinition): CreatureDefinition {
  switch (c.id) {
    case 'training-drone': return { ...c, model: 'watchSnail', name: 'Brass Snail', examine: 'A tiny gun nest on a sliding foot. Close the gap and strike the soft hinge under its shell.' };
    case 'echo-decoy': return { ...c, model: 'choirRay', name: 'Choir Ray', examine: 'Its fins hum in two keys. A well-placed coil dart breaks the chord.' };
    case 'plated-drone': return { ...c, model: 'mirrorCrab', name: 'Mirror Crab', examine: 'The purple shell reflects every blow. A thought travels straight through.' };
    case 'sim-wisp': return { ...c, model: 'lanternJelly', name: 'Lantern Jelly', examine: 'Light from another morning beats inside its bell.',
      containment: { ...c.containment!, procedures: 'Weaken the jelly and seal it while it still shines. A single specimen can hold the memory of an entire crew.' } };
    default: return c;
  }
}

const watchIssue: Readonly<Record<string,string>> = {
  'scrap-shock-baton': 'A brass boat hook wired to a pilot lamp. The inner curve sparks when it touches metal.',
  'scrap-coil-pistol': 'A short flare pistol rebuilt to fire a coil dart. Three hot rings around the barrel.',
  'scrap-psi-focus': 'A hand lens in a ring of brass, tuned to the beat of the Daystar.',
  'scrap-carapace': 'Overlapping green scales on an oilskin vest. A glass pressure gauge sits over the heart.',
  'scrap-gauntlets': 'Rigger’s cuffs with brass plates over the wrists and a hook for the safety line.',
};

// Keep the recipes, trade IDs and combat stats of already issued equipment.
export function watchGear(item: ItemDefinition): ItemDefinition {
  const examine = watchIssue[item.id];
  if (!examine || !item.equipment) return item;
  const primary = '#18847c', secondary = '#ffc162';
  const visual = { ...item.equipment.visual, primary, secondary, emissive: '#73f5e3', watchIssue: true };
  return { ...item, examine, iconColors: [primary,secondary], equipment: { ...item.equipment, visual } };
}
