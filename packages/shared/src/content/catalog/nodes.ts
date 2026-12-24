import type { SkillId } from '../../character/skills.ts';
import type { GatheringSource } from '../../crafting/gathering.ts';
import type { ObjectInteraction, WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import type { StreetStance } from '../furnishingCatalogue.ts';
import { DRESSING_THEMES } from '../prefabs/types.ts';

interface Harvest {
  readonly level: number;
  readonly gives: string;
  readonly experience: number;
  readonly doing: string;
  readonly charges?: number;
  readonly respawnTicks?: number;
  readonly attemptTicks?: number;
}

const gathering = (skill: SkillId, verb: string, { level, gives, experience, doing, charges = 4, respawnTicks = 40, attemptTicks = 4 }: Harvest): ObjectInteraction => {
  const gather: GatheringSource = { skill, level, itemId: gives, experience, progressVerb: doing, charges, respawnTicks, attemptTicks };
  return { verb, effects: [], gather };
};

interface Spot {
  readonly id: string;
  readonly name: string;
  readonly examine: string;
  readonly model: WorldObjectModel;
  readonly footprint?: WorldObjectDefinition['footprint'];
  readonly light?: WorldObjectDefinition['light'];
  readonly stands?: StreetStance;
}

const spot = ({ stands, ...piece }: Spot, interaction: ObjectInteraction, blocksMovement = true): WorldObjectDefinition => ({
  ...piece,
  blocksMovement,
  furnishing: { mount: 'free', homes: DRESSING_THEMES, ...(stands ? { stands } : {}) },
  interactions: [interaction],
});

const salvage = (piece: Spot, verb: string, harvest: Harvest): WorldObjectDefinition => spot(piece, gathering('salvage', verb, harvest));
const grown = (piece: Spot, verb: string, harvest: Harvest): WorldObjectDefinition => spot(piece, gathering('biochemistry', verb, harvest));
const trace = (piece: Spot, harvest: Omit<Harvest, 'doing'>): WorldObjectDefinition => spot(piece, gathering('salvage', 'Collect', { charges: 3, ...harvest, doing: 'Collecting the trace' }), false);

const SALVAGE_SPOTS: readonly WorldObjectDefinition[] = [
  salvage({ id: 'w1-drone', name: 'Wrecked Drone', examine: 'A maintenance unit crushed from the inside. Salvageable.', model: 'stillwaterDrone' }, 'Salvage', { level: 1, gives: 'scrap-metal', experience: 0.9, doing: 'Salvaging' }),
  salvage({ id: 'cable-drum', name: 'Cable Drum', examine: 'A drum of old signal cable. Every flat in the block has tapped it, and the copper is still good.', model: 'cableDrum' }, 'Strip', { level: 5, gives: 'copper-wire', experience: 1.1, doing: 'Stripping cable' }),
  salvage({ id: 'dredge-spot', name: 'Dredge Winch', examine: 'A winch over the canal. Drop the hook and haul up silt, iron and whatever is holding on to it.', model: 'dredgeWinch' }, 'Dredge', { level: 10, gives: 'silt-iron', experience: 1.4, doing: 'Dredging', charges: 5, respawnTicks: 50 }),
  salvage({ id: 'lock-gear', name: 'Sluice Gear', examine: 'A drive gear off the old floodgate, dumped when MCorp automated the sluices. The fittings knock out with a hammer.', model: 'lockGear' }, 'Salvage', { level: 15, gives: 'brass-fittings', experience: 1.7, doing: 'Knocking out fittings', charges: 5, respawnTicks: 50 }),
  salvage(
    { id: 'scrap-heap', name: 'Heavy Scrap Heap', examine: 'Engine blocks, lift counterweights and half a tram. Something underneath shifts now and then.', model: 'scrapHeap', footprint: { width: 2, height: 2 } },
    'Salvage',
    { level: 20, gives: 'heavy-scrap', experience: 2, doing: 'Salvaging', charges: 5, respawnTicks: 60, attemptTicks: 5 },
  ),
  salvage({ id: 'crusher-housing', name: 'Crusher Housing', examine: 'The split casing of a car crusher. The bearings rattle whenever a tram goes by.', model: 'crusherHousing' }, 'Salvage', { level: 25, gives: 'bearing-steel', experience: 2.3, doing: 'Prising out bearings', respawnTicks: 60 }),
  salvage({ id: 'wreck-plate', name: 'Barge Plate', examine: 'Hull plate off a barge that went down at the outfall. MCorp says it had no crew. The plate has fingernail marks.', model: 'hullPlate' }, 'Cut', { level: 30, gives: 'hull-plate', experience: 2.6, doing: 'Cutting plate', respawnTicks: 70 }),
  salvage({ id: 'rivet-seam', name: 'Rivet Seam', examine: 'A riveted seam of barge hull, propped up as a flood barrier. It still leaks, inwards.', model: 'rivetSeam' }, 'Cut', { level: 35, gives: 'hull-rivets', experience: 2.9, doing: 'Cutting rivets', respawnTicks: 75 }),
  salvage({ id: 'directorate-salvage', name: 'Breached Fittings', examine: 'Pale panel and cell fittings, torn loose in one pull. Salvage what you can carry.', model: 'cellSalvage' }, 'Salvage', { level: 40, gives: 'directorate-salvage', experience: 3.2, doing: 'Salvaging', respawnTicks: 80 }),
  salvage({ id: 'sprung-cell-door', name: 'Sprung Cell Door', examine: 'A cell door bent outwards off its hinges. The mesh is still warm.', model: 'sprungDoor' }, 'Salvage', { level: 44, gives: 'cell-mesh', experience: 3.4, doing: 'Peeling mesh', respawnTicks: 85 }),
  salvage({ id: 'vault-residue', name: 'Black Glass Crust', examine: 'A glassy crust where the wet well overflowed. Your reflection in it is late.', model: 'vaultResidue' }, 'Salvage', { level: 50, gives: 'vault-residue', experience: 4.2, doing: 'Salvaging', respawnTicks: 90 }),
];

const GROWN_SPOTS: readonly WorldObjectDefinition[] = [
  grown({ id: 'w1-culture', name: 'Hydroponic Tray', stands: 'row', examine: 'A ration crop grown under ultraviolet lamps.', model: 'stillwaterCulture' }, 'Harvest', { level: 1, gives: 'allotment-greens', experience: 0.9, doing: 'Harvesting', charges: 3, respawnTicks: 50 }),
  grown({ id: 'eel-trap', name: 'Eel Trap', examine: 'A wire-mesh trap on a cable, hung off the quay. Uma pays for whatever is in it. Mostly.', model: 'eelTrap' }, 'Check', { level: 1, gives: 'basin-eel', experience: 0.9, doing: 'Checking the trap', charges: 3 }),
  grown({ id: 'reed-bed', name: 'Storm-drain Reeds', examine: 'Tough reeds growing out of the canal wall. They lean towards the pumps.', model: 'reedBed' }, 'Cut', { level: 10, gives: 'reed-bundle', experience: 1.4, doing: 'Cutting reeds', charges: 5, respawnTicks: 50 }),
  grown({ id: 'culture-bench', name: 'Culture Bench', examine: 'Trays of pale fibre under a clinic lamp. The label says SKIN, crossed out, then CLOTH.', model: 'cultureBench' }, 'Harvest', { level: 20, gives: 'lab-culture', experience: 2, doing: 'Harvesting culture', respawnTicks: 60 }),
  grown({ id: 'tide-weed', name: 'Outfall Weed', examine: 'Dark weed swaying in the runoff, against the current.', model: 'tideWeed' }, 'Cut', { level: 30, gives: 'tide-weed', experience: 2.6, doing: 'Cutting weed', respawnTicks: 70 }),
  grown({ id: 'red-moss', name: 'Red Moss', examine: 'Moss as red as a quarantine light. It leans towards the beds.', model: 'redMoss' }, 'Harvest', { level: 40, gives: 'red-moss', experience: 3.2, doing: 'Harvesting moss', respawnTicks: 80 }),
  grown({ id: 'vault-bloom', name: 'Well Bloom', examine: 'Pale flowers rooted in wet concrete, all turned towards you.', model: 'vaultBloom' }, 'Harvest', { level: 50, gives: 'vault-bloom', experience: 4.2, doing: 'Harvesting bloom', respawnTicks: 90 }),
];

const TRACE_SPOTS: readonly WorldObjectDefinition[] = [
  spot({ id: 'w1-residue', name: 'Trace Leak', examine: 'Dust curls up out of the breach in the floor.', model: 'stillwaterResidue' }, gathering('salvage', 'Collect', { level: 1, gives: 'trace-dust', experience: 0.9, doing: 'Collecting the trace', charges: 3, respawnTicks: 60 })),
  trace({ id: 'culvert-trace', name: 'Drain Trace', examine: 'A bright smear where something was washed out of the storm drain. It hums.', model: 'greenTrace' }, { level: 10, gives: 'culvert-trace', experience: 1.4, respawnTicks: 70 }),
  trace({ id: 'amber-trace', name: 'Amber Trace', examine: 'A warm amber smear on the ward floor, in the shape of a sleeper.', model: 'amberTrace' }, { level: 20, gives: 'amber-trace', experience: 2, respawnTicks: 70 }),
  trace({ id: 'hull-trace', name: 'Hull Trace', examine: 'A violet smear inside the barge plate. It knocks if you put your ear to it.', model: 'violetTrace' }, { level: 30, gives: 'hull-trace', experience: 2.6, respawnTicks: 80 }),
  trace({ id: 'red-trace', name: 'Red Trace', examine: 'A cold red smear. It goes quiet when you look at it.', model: 'redTrace' }, { level: 40, gives: 'red-trace', experience: 3.5, respawnTicks: 90 }),
  trace({ id: 'vault-trace', name: 'Blue Trace', examine: 'A bright blue residue under the vessel. It pulses slowly, like breathing.', model: 'anomalyTrace' }, { level: 50, gives: 'vault-trace', experience: 4.8, respawnTicks: 100 }),
];

export const RESOURCE_SPOTS: readonly WorldObjectDefinition[] = [...SALVAGE_SPOTS, ...GROWN_SPOTS, ...TRACE_SPOTS];
