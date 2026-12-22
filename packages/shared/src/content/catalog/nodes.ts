import type { FurnishingProfile } from '../furnishingCatalogue.ts';
import type { CraftingStation } from '../../crafting/recipes.ts';
import type { GatheringSource } from '../../crafting/gathering.ts';
import type { SkillId } from '../../character/skills.ts';
import type { WorldObjectDefinition, WorldObjectModel } from '../../world/entities.ts';
import { DRESSING_THEMES } from '../prefabs/types.ts';

const spot = (id: string, name: string, examine: string, model: WorldObjectModel, verb: string, gather: Omit<GatheringSource, 'attemptTicks'> & { readonly attemptTicks?: number }, blocksMovement = true): WorldObjectDefinition => ({
  id,
  name,
  examine,
  model,
  blocksMovement,
  furnishing: { mount: 'free', homes: DRESSING_THEMES },
  interactions: [{ verb, effects: [], gather: { attemptTicks: 4, ...gather } }],
});

const source = (skill: SkillId, level: number, itemId: string, experience: number, progressVerb: string, charges = 4, respawnTicks = 40) => ({ skill, level, itemId, experience, progressVerb, charges, respawnTicks });

const station = (id: string, name: string, examine: string, model: WorldObjectModel, kind: CraftingStation, verb: string, homes: FurnishingProfile['homes'] = ['shop', 'works', 'industrial', 'lab', 'street', 'office']): WorldObjectDefinition => ({
  id,
  name,
  examine,
  model,
  blocksMovement: true,
  furnishing: { mount: 'free', homes },
  interactions: [{ verb, effects: [{ type: 'openCrafting', station: kind }] }],
});

export const WARD_SPOTS: readonly WorldObjectDefinition[] = [
  spot('scrap-pile', 'Scrap Pile', 'A heap of bent metal somebody left for anyone who wants it.', 'scrapPile', 'Salvage', source('salvage', 1, 'scrap-metal', 0.9, 'Salvaging')),
  spot('cable-drum', 'Cable Drum', 'A polymer reel of old signal cable, left to weather by the towpath. The copper inside is still good.', 'cableDrum', 'Salvage', source('salvage', 5, 'copper-wire', 1.1, 'Stripping cable', 4, 40)),
  spot('dredge-spot', 'Dredge Winch', 'A rusty winch over the basin. Drop the hook, haul up silt and whatever is in it.', 'dredgeWinch', 'Dredge', source('salvage', 10, 'silt-iron', 1.4, 'Dredging', 5, 50)),
  spot('eel-trap', 'Eel Trap', 'A wire-mesh trap on a cable, hung off the quay.', 'eelTrap', 'Check', source('biochemistry', 1, 'basin-eel', 0.9, 'Checking the trap', 3, 40)),
  spot('reed-bed', 'Reed Bed', 'Tough reeds growing thick along the canal bank.', 'reedBed', 'Cut', source('biochemistry', 10, 'reed-bundle', 1.4, 'Cutting reeds', 5, 50)),
  spot('faint-trace', 'Faint Trace', 'A smear of glowing dust where something passed through.', 'anomalyTrace', 'Study', source('research', 1, 'trace-dust', 0.9, 'Studying the trace', 3, 60), false),
  spot('culvert-trace', 'Culvert Trace', 'A bright smear of residue on the culvert stones. It hums.', 'greenTrace', 'Study', source('research', 10, 'culvert-trace', 1.4, 'Studying the trace', 3, 70), false),
  spot('culture-bench', 'Culture Bench', 'A lab bench of trays growing pale fibre. Nobody minds if you harvest it.', 'cultureBench', 'Harvest', source('biochemistry', 20, 'lab-culture', 2, 'Harvesting culture', 4, 60)),
  spot('amber-trace', 'Amber Trace', 'A warm amber smear on the holding-cell floor.', 'amberTrace', 'Study', source('research', 20, 'amber-trace', 2, 'Studying the trace', 3, 70), false),
  spot('lock-gear', 'Lock Gear', 'A lock-gate gear the size of a cartwheel, dumped here when the Cut stopped working. The fittings knock out with a hammer.', 'lockGear', 'Salvage', source('salvage', 15, 'brass-fittings', 1.7, 'Knocking out fittings', 5, 50)),
  spot('crusher-housing', 'Crusher Housing', 'The split casing of a rock crusher, dragged down to the slipway for scrap. The bearings rattle when the tide comes in.', 'crusherHousing', 'Salvage', source('salvage', 25, 'bearing-steel', 2.3, 'Prising out bearings', 4, 60)),
  spot('wreck-plate', 'Wreck Plate', 'Ship plate peeled off a wreck on the slipway. Cut it free.', 'hullPlate', 'Salvage', source('salvage', 30, 'hull-plate', 2.6, 'Cutting plate', 4, 70)),
  spot('tide-weed', 'Tide Weed', 'Dark weed swaying in the shallows, against the current.', 'tideWeed', 'Cut', source('biochemistry', 30, 'tide-weed', 2.6, 'Cutting weed', 4, 70)),
  spot('hull-trace', 'Hull Trace', 'A violet smear on the slipway. It knocks if you put your ear to it.', 'violetTrace', 'Study', source('research', 30, 'hull-trace', 2.6, 'Studying the trace', 3, 80), false),
  spot('rivet-seam', 'Rivet Seam', 'A riveted seam of ship plate, propped up as a barricade when the Cordon went in. It was a hull once. It still leaks.', 'rivetSeam', 'Salvage', source('salvage', 35, 'hull-rivets', 2.9, 'Cutting rivets', 4, 75)),
  spot('directorate-salvage', 'Breached Fittings', 'Cell fittings and pale panel, torn loose. Salvage what you can carry.', 'cellSalvage', 'Salvage', source('salvage', 40, 'directorate-salvage', 3.2, 'Salvaging', 4, 80)),
  spot('sprung-cell-door', 'Sprung Cell Door', 'A cell door bent outwards off its hinges. The mesh is still warm.', 'sprungDoor', 'Salvage', source('salvage', 44, 'cell-mesh', 3.4, 'Peeling mesh', 4, 85)),
  spot('red-moss', 'Red Moss', 'Moss as red as the warning lights. It leans towards the cells.', 'redMoss', 'Harvest', source('biochemistry', 40, 'red-moss', 3.2, 'Harvesting moss', 4, 80)),
  spot('red-trace', 'Red Trace', 'A cold red smear. It goes quiet when you look at it.', 'redTrace', 'Study', source('research', 40, 'red-trace', 3.5, 'Studying the trace', 3, 90), false),
  spot('vault-residue', 'Vault Residue', 'Black glassy crust on the Vault floor. Your reflection in it is late.', 'vaultResidue', 'Salvage', source('salvage', 50, 'vault-residue', 4.2, 'Salvaging', 4, 90)),
  spot('vault-bloom', 'Vault Bloom', 'Pale flowers in the dark, all turned towards you.', 'vaultBloom', 'Harvest', source('biochemistry', 50, 'vault-bloom', 4.2, 'Harvesting bloom', 4, 90)),
  spot('vault-trace', 'Vault Trace', 'A bright blue residue. It pulses slowly, like breathing.', 'anomalyTrace', 'Study', source('research', 50, 'vault-trace', 4.8, 'Studying the trace', 3, 100), false),
];

export const SCRAP_HEAP_SALVAGE = { verb: 'Salvage', effects: [], gather: { attemptTicks: 5, ...source('salvage', 20, 'heavy-scrap', 2, 'Salvaging', 5, 60) } } as const;

export const WARD_STATIONS: readonly WorldObjectDefinition[] = [
  station('ward-refinery', 'Refinery', 'An induction furnace with a crucible behind glass. Fenwick lets anyone use it, for a nod.', 'refinery', 'refinery', 'Refine'),
  station('ward-fabricator', 'Fabricator', 'A workbench with a press arm and a lot of clamps.', 'fabricator', 'fabricator', 'Assemble'),
  station('ward-synthesiser', 'Synthesiser', 'Two glass vats, a burner and a lot of tubing.', 'synthesiser', 'synthesiser', 'Synthesise'),
  station('ward-cooker', 'Cooker', 'A gas range with three burners, a stockpot and a wok that has never been fully clean.', 'cooker', 'cooker', 'Cook', ['canteen', 'shop', 'street', 'home']),
];

export const ALLOTMENT_HARVEST = { verb: 'Harvest', effects: [], gather: { attemptTicks: 4, ...source('biochemistry', 1, 'allotment-greens', 0.9, 'Harvesting', 3, 50) } } as const;
