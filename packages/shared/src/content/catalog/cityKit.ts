import { DRESSING_THEMES } from '../prefabs/types.ts';
import type { WorldObjectDefinition } from '../../world/entities.ts';
import type { FurnishingProfile } from '../furnishingCatalogue.ts';
import type { FurnishingKit } from '../furnishingKit.ts';
import { trade } from '../meridian/fixtureKit.ts';

type Prop = Pick<WorldObjectDefinition, 'id' | 'name' | 'examine' | 'model'> & Partial<Pick<WorldObjectDefinition, 'footprint' | 'light' | 'blocksMovement' | 'interactions' | 'modelScale'>> & { readonly furnishing: FurnishingProfile };

const prop = (definition: Prop): WorldObjectDefinition => ({ blocksMovement: true, interactions: [], ...definition });

const OUTDOORS = ['street', 'containment'] as const;
const INDOORS = ['shop', 'home', 'office', 'civic', 'transit', 'canteen', 'containment', 'works', 'industrial', 'freight', 'wet', 'garden', 'lab', 'medical', 'ward'] as const;
const PUBLIC = ['street', 'civic', 'transit', 'shop', 'canteen', 'office', 'containment'] as const;

export const CITY_KIT_OBJECTS: readonly WorldObjectDefinition[] = [
  prop({ id: 'street-lamp', name: 'Street Lamp', examine: 'A municipal light mast: a slim composite pole and a strip lamp on a cantilever arm, angled over the way it lights.', model: 'streetLamp', furnishing: { mount: 'free', homes: OUTDOORS, inRows: true, kerbside: true }, light: { radius: 4.1, color: '#ff2789', intensity: 0.62, beam: 0.75 } }),
  prop({ id: 'path-light', name: 'Path Light', examine: 'A knee-high light post that washes the path at your feet and nothing else.', model: 'pathLight', furnishing: { mount: 'free', homes: OUTDOORS, inRows: true, kerbside: true }, light: { radius: 3, color: '#cfefff', intensity: 0.5 } }),
  prop({ id: 'bollard', name: 'Bollard', examine: 'Keeps the traffic off the pavement, mostly.', model: 'bollard', furnishing: { mount: 'free', homes: OUTDOORS, inRows: true } }),
  prop({ id: 'street-bench', name: 'Bench', examine: 'Slats worn pale where people wait.', model: 'streetBench', furnishing: { mount: 'seat', homes: ['street', 'civic', 'transit', 'containment'], seatsAt: 'view' } }),
  prop({ id: 'litter-bin', name: 'Litter Bin', examine: 'Full. It is always full.', model: 'litterBin', furnishing: { mount: 'free', homes: PUBLIC } }),
  prop({ id: 'vending-machine', name: 'Vending Machine', examine: 'Lit up and humming. Most of the buttons still work.', model: 'vendingMachine', light: { radius: 2, color: '#4fe3ff', intensity: 0.8 }, furnishing: { mount: 'backed', homes: [...PUBLIC, 'home'] }, interactions: [trade('quick-rations')] }),
  prop({ id: 'dumpster', name: 'Dumpster', examine: 'Whatever is in there has been in there a while.', model: 'dumpster', footprint: { width: 2, height: 1 }, furnishing: { mount: 'backed', homes: ['street'] } }),
  prop({ id: 'utility-pole', name: 'Utility Pole', examine: 'Steel, cable trunking, a junction box and a hundred torn flyers.', model: 'utilityPole', furnishing: { mount: 'free', homes: ['street'] } }),
  prop({ id: 'parked-car', name: 'Parked Car', examine: 'Nobody has driven it in a long time. There is a ticket under the wiper.', model: 'parkedCar', footprint: { width: 2, height: 1 }, furnishing: { mount: 'free', homes: ['street'] } }),
  prop({ id: 'food-stall', name: 'Food Stall', examine: 'Noodles, steam and a sign that buzzes.', model: 'foodStall', light: { radius: 3, color: '#ffb04f', intensity: 0.9 }, footprint: { width: 2, height: 1 }, furnishing: { mount: 'free', stands: 'backed', homes: ['street'] }, interactions: [trade('quick-rations')] }),
  prop({ id: 'checkpoint-barrier', name: 'Checkpoint Barrier', examine: 'An MCorp boom gate. The light means wait.', model: 'checkpointBarrier', furnishing: { mount: 'free', homes: OUTDOORS } }),
  prop({ id: 'steam-vent', name: 'Steam Vent', examine: 'Warm air from somewhere underneath.', model: 'steamVent', blocksMovement: false, furnishing: { mount: 'flat', homes: OUTDOORS } }),
  prop({ id: 'neon-sign', name: 'Neon Sign', examine: 'Some of the letters are lit.', model: 'neonSign', blocksMovement: false, light: { radius: 4, color: '#ff4fa8', intensity: 1.4, flicker: true }, furnishing: { mount: 'wall', homes: ['street', 'shop', 'canteen'] } }),
  prop({ id: 'neon-sign-cyan', name: 'Neon Sign', examine: 'Cold blue letters, most of them working.', model: 'neonSignCyan', blocksMovement: false, light: { radius: 4, color: '#4fe3ff', intensity: 1.3, flicker: true }, furnishing: { mount: 'wall', homes: ['street', 'shop', 'canteen'] } }),
  prop({ id: 'neon-sign-acid', name: 'Neon Sign', examine: 'Acid green. You can read it with your eyes shut.', model: 'neonSignAcid', blocksMovement: false, light: { radius: 4, color: '#b6ff4f', intensity: 1.2, flicker: true }, furnishing: { mount: 'wall', homes: ['street', 'shop', 'canteen'] } }),
  prop({ id: 'flood-mast', name: 'Flood Mast', examine: 'MCorp floodlights. Nothing crosses this ground unlit.', model: 'floodMast', light: { radius: 5, color: '#a8c8e8', intensity: 0.45, beam: 1.8 }, furnishing: { mount: 'free', homes: OUTDOORS } }),
  prop({ id: 'holo-billboard', name: 'Holo Billboard', examine: 'A projected advert that keeps changing its mind. The MCorp mark comes round every other time.', model: 'holoBillboard', light: { radius: 4, color: '#8ad8ff', intensity: 0.7 }, furnishing: { mount: 'free', homes: OUTDOORS } }),
  prop({ id: 'burn-barrel', name: 'Burn Barrel', examine: 'An oil drum with a fire in it. Somebody keeps it fed.', model: 'burnBarrel', light: { radius: 3, color: '#ff7a2a', intensity: 0.8, flicker: true }, furnishing: { mount: 'free', homes: ['street', 'industrial', 'works', 'camp'] } }),
  prop({ id: 'shop-awning', name: 'Awning', examine: 'Striped canvas over a shopfront.', model: 'shopAwning', blocksMovement: false, furnishing: { mount: 'wall', homes: ['street'] } }),
  prop({ id: 'security-camera', name: 'Security Camera', examine: 'The red light blinks. Someone is watching, or nobody is.', model: 'securityCamera', blocksMovement: false, furnishing: { mount: 'wall', homes: ['street', ...INDOORS] } }),
  prop({ id: 'notice-board', name: 'Notice Board', examine: 'Lost pets, rooms to let, and an MCorp curfew notice.', model: 'noticeBoard', blocksMovement: false, furnishing: { mount: 'wall', homes: ['street', 'chapel', ...INDOORS] } }),
  prop({ id: 'mcorp-sign', name: 'MCorp Sign', examine: 'The MCorp mark, and the rules of the site beneath it.', model: 'siteSign', blocksMovement: false, furnishing: { mount: 'wall', homes: OUTDOORS } }),
  prop({ id: 'counter', name: 'Counter', examine: 'A long counter, wiped down often.', model: 'counter', furnishing: { mount: 'free', homes: INDOORS, surface: true, inRows: true } }),
  prop({ id: 'shelving', name: 'Shelving', examine: 'Shelves of tins, boxes and things in jars.', model: 'shelving', furnishing: { mount: 'backed', homes: ['shop', 'home', 'office', 'canteen', 'works', 'industrial', 'freight', 'wet', 'garden', 'lab', 'medical', 'ward'], inRows: true } }),
  prop({ id: 'table', name: 'Table', examine: 'A table with a ring on it from every cup.', model: 'table', furnishing: { mount: 'free', homes: INDOORS, surface: true, inRows: true } }),
  prop({ id: 'chair', name: 'Chair', examine: 'A chair. It wobbles.', model: 'chair', furnishing: { mount: 'seat', homes: INDOORS, seatsAt: 'surface' } }),
  prop({ id: 'bed', name: 'Bed', examine: 'A narrow bed with a thin blanket.', model: 'bed', furnishing: { mount: 'free', homes: ['home', 'ward', 'medical', 'dormitory'], inRows: true } }),
  prop({ id: 'containment-cell', name: 'Containment Cell', examine: 'A low-security cell. Amber means occupied, or recently.', model: 'containmentCell', footprint: { width: 2, height: 2 }, furnishing: { mount: 'free', homes: ['containment'] } }),
  prop({ id: 'keycard-reader', name: 'Keycard Reader', examine: 'It wants a card you do not have.', model: 'keycardReader', blocksMovement: false, furnishing: { mount: 'wall', homes: ['containment'] } }),
  prop({ id: 'washing-line', name: 'Washing Line', examine: "Shirts, sheets and somebody's good coat, drying in the soot.", model: 'washingLine', furnishing: { mount: 'free', homes: ['street', 'home'], inRows: true } }),
  prop({ id: 'mooring-post', name: 'Mooring Post', examine: 'Cast iron, worn smooth by a century of rope.', model: 'mooringPost', furnishing: { mount: 'free', homes: ['street'], inRows: true } }),
  prop({ id: 'washer', name: 'Washing Machine', examine: 'Industrial, coin-fed and older than you.', model: 'washer', furnishing: { mount: 'backed', homes: ['wet', 'home', 'shop'], inRows: true } }),
  prop({ id: 'secure-cell', name: 'Secure Cell', examine: 'A high-security cell. The red band means do not open, whatever it tells you.', model: 'secureCell', footprint: { width: 2, height: 2 }, furnishing: { mount: 'free', homes: ['containment'] } }),
  prop({ id: 'lab-bench', name: 'Lab Bench', examine: 'Glassware, a sample scanner and a coffee ring.', model: 'labBench', furnishing: { mount: 'free', homes: ['lab', 'medical', 'containment'], surface: true, inRows: true } }),
  prop({ id: 'bar-back', name: 'Back Bar', examine: 'Bottles three deep in front of a smoked mirror. The good ones are on the top shelf, out of reach.', model: 'barBack', light: { radius: 2, color: '#ffb35a', intensity: 0.5 }, furnishing: { mount: 'backed', homes: ['canteen', 'shop'], inRows: true } }),
  prop({ id: 'bar-stool', name: 'Bar Stool', examine: 'A stool bolted to the floor so nobody can take it home.', model: 'barStool', furnishing: { mount: 'seat', homes: ['canteen', 'shop'], seatsAt: 'surface', backless: true } }),
  prop({ id: 'bar-sign', name: 'Neon Sign', examine: 'Pink neon over the door. Whether it spells the word or draws the glass, you know where you are.', model: 'barSign', blocksMovement: false, light: { radius: 4, color: '#ff4fa8', intensity: 1.4, flicker: true }, furnishing: { mount: 'wall', homes: ['street', 'shop', 'canteen'] } }),
  prop({ id: 'arcade-cabinet', name: 'Arcade Cabinet', examine: 'A game older than the flood, rewired twice. The high score belongs to nobody you know.', model: 'arcadeCabinet', light: { radius: 2, color: '#ff4fa8', intensity: 0.7 }, furnishing: { mount: 'backed', homes: ['shop', 'canteen'], inRows: true } }),
  prop({ id: 'bread-oven', name: 'Bread Oven', examine: 'A brick oven, warm all night. The protein loaves come out grey and smelling of almost-bread.', model: 'breadOven', light: { radius: 3, color: '#ff8a3a', intensity: 0.8, flicker: true }, furnishing: { mount: 'backed', homes: ['shop', 'canteen'] } }),
  prop({ id: 'bread-rack', name: 'Bread Rack', examine: 'Loaves cooling on wooden slats, each one stamped with the co-op mark.', model: 'breadRack', furnishing: { mount: 'backed', homes: ['shop', 'canteen'], inRows: true } }),
  prop({ id: 'filing-cabinet', name: 'Filing Cabinet', examine: 'Four drawers of forms in triplicate. One drawer is locked and labelled in red.', model: 'filingCabinet', furnishing: { mount: 'backed', homes: ['office', 'civic', 'lab', 'medical', 'containment', 'transit', 'archive', 'post', 'camp'], inRows: true } }),
  prop({ id: 'desk', name: 'Desk', examine: 'A desk, a terminal and a stack of things to be dealt with tomorrow.', model: 'desk', furnishing: { mount: 'free', homes: ['office', 'civic', 'lab', 'medical', 'containment', 'transit', 'archive', 'post', 'camp', 'shop'], surface: true, inRows: true } }),
  prop({ id: 'candle-stand', name: 'Candle Stand', examine: 'A tray of candles, one for each name. Someone keeps them lit.', model: 'candleStand', light: { radius: 3, color: '#ffc46a', intensity: 0.8, flicker: true }, furnishing: { mount: 'free', homes: ['chapel', 'civic', 'home'] } }),
  prop({ id: 'map-table', name: 'Map Table', examine: 'A lit map of the city with pins for every patrol. The red pins are the ones that did not report back.', model: 'mapTable', light: { radius: 2, color: '#3fbf7f', intensity: 0.5 }, furnishing: { mount: 'free', homes: ['office', 'camp', 'civic', 'lab', 'containment'], surface: true, inRows: true } }),
  prop({ id: 'radio-set', name: 'Radio Set', examine: 'A field radio stacked on a bench, hissing. Every channel but one is static.', model: 'radioSet', furnishing: { mount: 'backed', homes: ['office', 'camp', 'lab', 'civic', 'transit', 'containment', 'works', 'post'] } }),
  prop({ id: 'weapon-rack', name: 'Weapon Rack', examine: 'Rifles chained through the trigger guards. The chain is newer than the rifles.', model: 'weaponRack', furnishing: { mount: 'backed', homes: ['office', 'camp', 'containment', 'shop'], inRows: true } }),
  prop({ id: 'sofa', name: 'Sofa', examine: 'Soft, worn and slightly too low. People wait here longer than they mean to.', model: 'sofa', furnishing: { mount: 'seat', homes: ['office', 'civic', 'home', 'transit', 'canteen'], seatsAt: 'view' } }),
  prop({ id: 'pot-plant', name: 'Pot Plant', examine: 'A plant somebody waters. It is doing better than most things here.', model: 'potPlant', furnishing: { mount: 'free', homes: INDOORS } }),
  prop({ id: 'parcel-shelf', name: 'Parcel Shelves', examine: 'Parcels in brown paper, sorted by a system only the courier understands.', model: 'parcelShelf', furnishing: { mount: 'backed', homes: ['office', 'shop', 'freight', 'transit', 'post'], inRows: true } }),
  prop({ id: 'crate-stack', name: 'Crates', examine: 'Crates stencilled for three different owners, none of them here.', model: 'crateStack', furnishing: { mount: 'free', homes: ['shop', 'freight', 'works', 'industrial', 'camp', 'office', 'post'] } }),
  prop({ id: 'barricade', name: 'Barricade', examine: 'Desks, doors and crates, stacked by people in a hurry.', model: 'barricade', furnishing: { mount: 'free', homes: DRESSING_THEMES } }),
];

export const CITY_KIT: FurnishingKit = {
  objects: CITY_KIT_OBJECTS,
  signatures: { street: ['street-lamp', 'path-light', 'flood-mast'], shop: ['counter', 'shelving'], home: ['bed'], containment: ['containment-cell', 'secure-cell'], lab: ['lab-bench'], ward: ['bed'] },
};
