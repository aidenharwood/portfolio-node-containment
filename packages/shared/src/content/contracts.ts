import { experienceStepAt, SKILL_INFO, type SkillId } from '../character/skills.ts';
import { COMMENDATION_ITEM_ID, type ContractCadence, type ContractDefinition, type ContractObjective } from '../contracts/contract.ts';
import { TIER_LEVEL_FLOORS } from '../crafting/tiers.ts';
import { CURRENCY_ITEM_ID } from '../economy/shop.ts';
import type { Condition } from '../rules/conditions.ts';
import { WORKSHOP_RECIPES } from './catalog/items.ts';
import { UNIT_THIRTEEN } from './meridian/places.ts';

interface ContractDraft {
  readonly id: string;
  readonly name: string;
  readonly brief: string;
  readonly tier: number;
  readonly requires: readonly Condition[];
  readonly objective: ContractObjective;
  readonly skill?: SkillId;
}

const OBJECTIVE_SKILL: Readonly<Record<ContractObjective['type'], SkillId>> = {
  defeat: 'fortitude',
  contain: 'containment',
  gather: 'salvage',
  craft: 'refining',
};

const SCRIP_PER_TIER: Readonly<Record<ContractCadence, number>> = { daily: 45, weekly: 220 };
const COMMENDATIONS: Readonly<Record<ContractCadence, number>> = { daily: 3, weekly: 12 };
const LEVEL_SHARE: Readonly<Record<ContractCadence, number>> = { daily: 0.5, weekly: 2 };
const EXPERIENCE_FLOOR: Readonly<Record<ContractCadence, number>> = { daily: 20, weekly: 80 };

function contract(cadence: ContractCadence, draft: ContractDraft): ContractDefinition {
  const { skill: override, ...rest } = draft;
  const skill = override ?? OBJECTIVE_SKILL[draft.objective.type];
  const scrip = SCRIP_PER_TIER[cadence] * draft.tier;
  const experience = Math.max(EXPERIENCE_FLOOR[cadence], Math.round(experienceStepAt(TIER_LEVEL_FLOORS[draft.tier - 1] ?? 1) * LEVEL_SHARE[cadence]));
  const commendations = COMMENDATIONS[cadence] + Math.floor(draft.tier / 3) * (cadence === 'daily' ? 1 : 3);
  return {
    ...rest,
    id: `${cadence}:${draft.id}`,
    cadence,
    commendations,
    rewards: [
      { type: 'giveItem', itemId: CURRENCY_ITEM_ID, count: scrip },
      { type: 'grantExperience', skill, amount: experience },
      { type: 'giveItem', itemId: COMMENDATION_ITEM_ID, count: commendations },
    ],
    rewardSummary: `${scrip} scrip, ${experience} ${SKILL_INFO[skill].name} XP, ${commendations} commendations`,
  };
}

const daily = (draft: ContractDraft) => contract('daily', draft);
const weekly = (draft: ContractDraft) => contract('weekly', draft);

const arrived: Condition = { type: 'questCompleted', questId: UNIT_THIRTEEN };
const fought = (atLeast: number): Condition => ({ type: 'combatLevel', atLeast });
const trained = (id: SkillId, atLeast: number): Condition => ({ type: 'skillLevel', skill: id, atLeast });

const defeat = (count: number, ...creatureIds: string[]): ContractObjective => ({ type: 'defeat', creatureIds, count });
const contain = (count: number, ...creatureIds: string[]): ContractObjective => ({ type: 'contain', creatureIds, count });
const gather = (count: number, ...itemIds: string[]): ContractObjective => ({ type: 'gather', itemIds, count });
const craft = (count: number, ...itemIds: string[]): ContractObjective => ({ type: 'craft', itemIds, count });

export const SCRAP_GEAR: readonly string[] = WORKSHOP_RECIPES.filter((recipe) => recipe.station === 'fabricator' && recipe.level === 1).map((recipe) => recipe.output.itemId);

export const CONTRACTS: readonly ContractDefinition[] = [
  daily({ id: 'crawler-cull', name: 'Crawler Cull', brief: 'Wire crawlers are eating the feeds along Scrap Row. Thin them out before Block 12 goes dark again.', tier: 1, requires: [arrived], objective: defeat(6, 'wire-crawler') }),
  daily({ id: 'jay-watch', name: 'Jay Watch', brief: 'The patch jays have started reading door codes out loud. Bring a few down.', tier: 1, requires: [arrived], objective: defeat(5, 'patch-jay') }),
  daily({ id: 'gallery-service', name: 'Gallery Service', brief: 'W1 wants its gallery guns, veils and frames put through their paces. Break them; they will be back up by lunch.', tier: 1, requires: [arrived], objective: defeat(8, 'training-drone', 'echo-decoy', 'plated-drone') }),
  daily({ id: 'scrap-drive', name: 'Scrap Drive', brief: 'Bo’s press is running empty. The wrecks round Floodline are free for the taking.', tier: 1, requires: [arrived], objective: gather(15, 'scrap-metal') }),
  daily({ id: 'eel-quota', name: 'Eel Quota', brief: 'Uma runs out of eel by noon. Check the traps off the pier.', tier: 1, requires: [arrived], objective: gather(8, 'basin-eel'), skill: 'biochemistry' }),
  daily({ id: 'tray-round', name: 'Tray Round', brief: 'The hydroponic trays behind Block 12 are ready again. Pick them before the ration office counts them.', tier: 1, requires: [arrived], objective: gather(8, 'allotment-greens'), skill: 'biochemistry' }),
  daily({ id: 'dust-ledger', name: 'Dust Ledger', brief: 'Fresh trace leaks open in the paving every night. Study them and bring the dust.', tier: 1, requires: [arrived], objective: gather(8, 'trace-dust'), skill: 'research' }),
  daily({ id: 'plate-stock', name: 'Plate Stock', brief: 'Press scrap into plating. Every repair crew in Sector 12 goes through it.', tier: 1, requires: [arrived], objective: craft(6, 'scrap-plating') }),
  daily({ id: 'kit-order', name: 'Kit Order', brief: 'The waterworks crews need kit. Assemble scrap gear at a fabricator, any pieces.', tier: 1, requires: [arrived], objective: craft(3, ...SCRAP_GEAR), skill: 'engineering' }),
  daily({ id: 'mimic-drill', name: 'Mimic Drill', brief: 'Keep your hand in. Wear down pipe mimics in the W1 vault and seal them alive.', tier: 1, requires: [arrived], objective: contain(3, 'well-echo') }),
  daily({ id: 'perimeter-recovery', name: 'Perimeter Recovery', brief: 'Sentries have walked off their posts at the Outfall and are reading residents their rights. Switch them off.', tier: 2, requires: [arrived], objective: defeat(6, 'drill-sentry') }),
  daily({ id: 'night-rounds', name: 'Night Rounds', brief: 'The C4 orderlies are putting visitors to bed. Walk the wards and stand them down.', tier: 2, requires: [arrived, fought(3)], objective: defeat(6, 'c4-orderly') }),
  daily({ id: 'blink-jars', name: 'Blink Jars', brief: 'Research wants borrowed blinks, alive. Interrupt the loop, then seal it.', tier: 2, requires: [arrived, fought(3)], objective: contain(3, 'c4-blink') }),
  daily({ id: 'duct-clearance', name: 'Duct Clearance', brief: 'Rats are chewing the risers in Block 12 and Court 36. Clear the ducts before the lights go.', tier: 2, requires: [arrived, fought(3)], objective: defeat(6, 'duct-rat') }),
  daily({ id: 'stray-round', name: 'Stray Round', brief: 'Guard units nobody renewed are still walking Bolt House. End their shift.', tier: 2, requires: [arrived, fought(5)], objective: defeat(6, 'stray-hound') }),
  daily({ id: 'final-reminders', name: 'Final Reminders', brief: 'The billing floor of the relay has started collecting by itself. Unplug the desk turrets.', tier: 2, requires: [arrived, fought(6)], objective: defeat(6, 'billing-turret') }),
  daily({ id: 'mite-count', name: 'Mite Count', brief: 'Cable mites are unspooling the pump tower and the relay. Wind them up.', tier: 3, requires: [arrived, fought(9)], objective: defeat(6, 'cable-mite') }),
  daily({ id: 'lost-parcels', name: 'Lost Parcels', brief: 'Customs wants its undelivered parcels back, sealed and still moving.', tier: 3, requires: [arrived, trained('containment', 9)], objective: contain(3, 'parcel-wisp') }),
  daily({ id: 'arrears', name: 'Arrears', brief: 'The Toll House frames have begun charging people for walking past. Close the account.', tier: 4, requires: [arrived, fought(12)], objective: defeat(6, 'arrears-frame') }),
  daily({ id: 'lights-out', name: 'Lights Out', brief: 'Lamp moths have drunk every sign on the east roofs. Bring some down alive.', tier: 4, requires: [arrived, trained('containment', 13)], objective: contain(3, 'lamp-moth') }),
  daily({ id: 'porter-shift', name: 'Porter Shift', brief: 'The night porters are making beds with people already in them. Relieve them.', tier: 5, requires: [arrived, fought(15)], objective: defeat(6, 'night-porter') }),
  daily({ id: 'log-out', name: 'Log Out', brief: 'Three players in the Bright Room have been idle since spring. Log them out.', tier: 6, requires: [arrived, fought(18)], objective: defeat(6, 'sim-ghost') }),
  daily({ id: 'counter-repo', name: 'Counter-Repossession', brief: 'Canal Court is being repossessed one tenant at a time. Repossess the hounds.', tier: 6, requires: [arrived, fought(20)], objective: defeat(6, 'repo-hound') }),
  daily({ id: 'blow-down', name: 'Blow-Down', brief: 'Pressure is climbing in the pump tower with nobody at the valve. Bleed it off.', tier: 7, requires: [arrived, fought(24)], objective: defeat(6, 'steam-wraith') }),
  daily({ id: 'demolition', name: 'Demolition Order', brief: 'Block 7 is walking about in the Cold Store. Finish knocking it down.', tier: 7, requires: [arrived, fought(27)], objective: defeat(5, 'rebar-brute') }),
  daily({ id: 'headcount', name: 'Headcount', brief: 'Quayside has more tenants than keys again. Correct the register.', tier: 8, requires: [arrived, fought(30)], objective: defeat(6, 'hollow-tenant') }),
  daily({ id: 'counter-claim', name: 'Counter-Claim', brief: 'The bailiffs took the fourth floor of Slip House and will not give it back. Serve them.', tier: 9, requires: [arrived, fought(33)], objective: defeat(6, 'bailiff') }),
  daily({ id: 'missing-files', name: 'Missing Files', brief: 'The relay’s records floor is rewriting the staff list. Strike out what is doing it.', tier: 9, requires: [arrived, fought(36)], objective: defeat(6, 'redacted-clerk') }),
  daily({ id: 'door-policy', name: 'Door Policy', brief: 'Breaker frames are opening doors in the pump tower that were never closed. Stop them.', tier: 10, requires: [arrived, fought(40)], objective: defeat(6, 'breaker-frame') }),
  daily({ id: 'dead-air', name: 'Dead Air', brief: 'The top floor of the relay is on every channel at once. Take it off the air.', tier: 11, requires: [arrived, fought(44)], objective: defeat(6, 'carrier-wave') }),
  daily({ id: 'wire-pull', name: 'Wire Pull', brief: 'The signal crews are short of copper. Strip the old cable drums on Scrap Row.', tier: 2, requires: [arrived, trained('salvage', 5)], objective: gather(10, 'copper-wire') }),
  daily({ id: 'dredge-shift', name: 'Dredge Shift', brief: 'Haul silt iron out of the canal before the pumps choke on it.', tier: 3, requires: [arrived, trained('salvage', 10)], objective: gather(12, 'silt-iron') }),
  daily({ id: 'reed-cutting', name: 'Reed Cutting', brief: 'Reeds are growing through the canal wall. Cut them back; the cloth looms take every bundle.', tier: 3, requires: [arrived, trained('biochemistry', 10)], objective: gather(12, 'reed-bundle'), skill: 'biochemistry' }),
  daily({ id: 'drain-survey', name: 'Drain Survey', brief: 'Something keeps washing up in the storm drains. It hums. Study it and bring samples.', tier: 3, requires: [arrived, trained('research', 10)], objective: gather(6, 'culvert-trace'), skill: 'research' }),
  daily({ id: 'ferro-rolling', name: 'Ferro Rolling', brief: 'Roll canal iron into ferro plating for the flood barriers.', tier: 3, requires: [arrived, trained('refining', 10)], objective: craft(4, 'ferro-plating') }),
  daily({ id: 'sluice-gears', name: 'Sluice Gears', brief: 'MCorp dumped the old floodgate drives on the Outfall. Knock the fittings out before they rust shut.', tier: 4, requires: [arrived, trained('salvage', 15)], objective: gather(10, 'brass-fittings') }),
  daily({ id: 'heavy-haul', name: 'Heavy Haul', brief: 'The big heaps on Scrap Row have heavy stock in them. Dig it out before the crawlers do.', tier: 6, requires: [arrived, trained('salvage', 20)], objective: gather(12, 'heavy-scrap') }),
  daily({ id: 'culture-check', name: 'Culture Check', brief: 'The clinic’s cultures are outgrowing their trays. Harvest them back to the line.', tier: 6, requires: [arrived, trained('biochemistry', 20)], objective: gather(8, 'lab-culture'), skill: 'biochemistry' }),
  daily({ id: 'amber-survey', name: 'Amber Survey', brief: 'Sleepers leave amber behind faster than anyone can log it. Study the ward floors.', tier: 6, requires: [arrived, trained('research', 20)], objective: gather(8, 'amber-trace'), skill: 'research' }),
  daily({ id: 'plasteel-press', name: 'Plasteel Press', brief: 'Press plasteel plating for the tower crews. They lose a panel every storm.', tier: 6, requires: [arrived, trained('refining', 20)], objective: craft(4, 'plasteel-plating') }),
  daily({ id: 'kit-bench', name: 'Kit Bench', brief: 'Field teams go through kits faster than the refineries turn them out. Refine a few, any line.', tier: 6, requires: [arrived, trained('refining', 30)], objective: craft(4, 'overdrive-kit-3', 'optics-kit-3', 'tuning-kit-3') }),
  daily({ id: 'bearing-pull', name: 'Bearing Pull', brief: 'The crusher on Scrap Row will not run again, but its bearings will. Prise them out.', tier: 7, requires: [arrived, trained('salvage', 25)], objective: gather(8, 'bearing-steel') }),
  daily({ id: 'barge-plate', name: 'Barge Plate', brief: 'Cut plate off the barge at the Outfall. Mind the side with the marks.', tier: 8, requires: [arrived, trained('salvage', 30)], objective: gather(10, 'hull-plate') }),
  daily({ id: 'weed-cutting', name: 'Weed Cutting', brief: 'Outfall weed is fouling the drains and growing upstream. Cut it back.', tier: 8, requires: [arrived, trained('biochemistry', 30)], objective: gather(10, 'tide-weed'), skill: 'biochemistry' }),
  daily({ id: 'barge-survey', name: 'Barge Survey', brief: 'Put an ear to the barge plate and write down what knocks. Bring the residue.', tier: 8, requires: [arrived, trained('research', 30)], objective: gather(6, 'hull-trace'), skill: 'research' }),
  daily({ id: 'duralloy-run', name: 'Duralloy Run', brief: 'Re-roll barge plate into duralloy. The lift crews pay by the sheet.', tier: 8, requires: [arrived, trained('refining', 30)], objective: craft(4, 'duralloy-plating') }),
  daily({ id: 'breach-strip', name: 'Breach Strip', brief: 'Strip the breached fittings before MCorp counts them.', tier: 10, requires: [arrived, trained('salvage', 40)], objective: gather(10, 'directorate-salvage') }),
  daily({ id: 'moss-scrape', name: 'Moss Scrape', brief: 'Red moss is climbing the bed frames again. Scrape it back to the wall.', tier: 10, requires: [arrived, trained('biochemistry', 40)], objective: gather(8, 'red-moss'), skill: 'biochemistry' }),
  daily({ id: 'red-survey', name: 'Red Survey', brief: 'Study what leaks out behind the twin red bars. Do not read it aloud.', tier: 10, requires: [arrived, trained('research', 40)], objective: gather(6, 'red-trace'), skill: 'research' }),
  daily({ id: 'glass-scrape', name: 'Glass Scrape', brief: 'Chip the black crust off the W1 vault before it closes over the drain.', tier: 12, requires: [arrived, trained('salvage', 50)], objective: gather(8, 'vault-residue') }),
  daily({ id: 'bloom-picking', name: 'Bloom Picking', brief: 'Pick the wet well’s flowers while they are facing the other way.', tier: 12, requires: [arrived, trained('biochemistry', 50)], objective: gather(8, 'vault-bloom'), skill: 'biochemistry' }),
  daily({ id: 'deep-survey', name: 'Deep Survey', brief: 'Something under the W1 vessel breathes in time with the pumps. Study what it leaves.', tier: 12, requires: [arrived, trained('research', 50)], objective: gather(6, 'vault-trace'), skill: 'research' }),
  weekly({ id: 'pest-control', name: 'Sector Pest Control', brief: 'A week keeping Sector 12 and the Spill clear of crawlers and jays.', tier: 1, requires: [arrived], objective: defeat(30, 'wire-crawler', 'patch-jay') }),
  weekly({ id: 'stockpile', name: 'Scrap Stockpile', brief: 'The block committee is building a reserve MCorp does not know about. Salvage scrap from the wrecks.', tier: 1, requires: [arrived], objective: gather(60, 'scrap-metal') }),
  weekly({ id: 'refinery-shift', name: 'Refinery Shift', brief: 'Put in a full week on the refinery.', tier: 1, requires: [arrived], objective: craft(20, 'scrap-plating') }),
  weekly({ id: 'mimic-docket', name: 'Mimic Docket', brief: 'Ten pipe mimics, sealed and filed. Research will say it is for the paperwork.', tier: 2, requires: [arrived, fought(3)], objective: contain(10, 'well-echo') }),
  weekly({ id: 'ward-sweep', name: 'Ward Sweep', brief: 'A week of night rounds on the C4 sleep floor, until the wards stay quiet.', tier: 2, requires: [arrived, fought(4)], objective: defeat(30, 'c4-orderly', 'c4-blink') }),
  weekly({ id: 'perimeter-sweep', name: 'Perimeter Sweep', brief: 'A week clearing stray sentries off the Outfall.', tier: 2, requires: [arrived, fought(4)], objective: defeat(25, 'drill-sentry') }),
  weekly({ id: 'upstairs-rounds', name: 'Upstairs Rounds', brief: 'A week clearing the upper floors, from the ducts to the billing desks.', tier: 3, requires: [arrived, fought(6)], objective: defeat(30, 'duct-rat', 'stray-hound', 'billing-turret', 'signal-jay', 'cable-mite') }),
  weekly({ id: 'lift-service', name: 'Lift Service', brief: 'The old Block 12 lift keeps coming back up. Send it down for good, as often as it takes.', tier: 5, requires: [arrived, fought(16)], objective: defeat(5, 'lift-knocker') }),
  weekly({ id: 'live-catch', name: 'Live Catch', brief: 'Research has empty cells and a long list. Bring them residents, sealed.', tier: 6, requires: [arrived, trained('containment', 13)], objective: contain(12, 'parcel-wisp', 'lamp-moth', 'sim-ghost', 'steam-wraith') }),
  weekly({ id: 'tenancy-dispute', name: 'Tenancy Dispute', brief: 'A week in the condemned flats, on the tenants’ side.', tier: 9, requires: [arrived, fought(30)], objective: defeat(25, 'hollow-tenant', 'bailiff', 'repo-hound') }),
  weekly({ id: 'rent-strike', name: 'Rent Strike', brief: 'Go up to the relay roof and tell the Landlord that nobody is paying.', tier: 12, requires: [arrived, fought(48)], objective: defeat(3, 'the-landlord') }),
  weekly({ id: 'trace-ledger', name: 'Trace Ledger', brief: 'Research wants a week of samples: drain, amber, anything that hums.', tier: 6, requires: [arrived, trained('research', 10)], objective: gather(30, 'culvert-trace', 'amber-trace'), skill: 'research' }),
  weekly({ id: 'press-shift', name: 'Press Shift', brief: 'A full week on the hot press: ferro, plasteel, whatever the tower crews ask for.', tier: 6, requires: [arrived, trained('refining', 20)], objective: craft(20, 'ferro-plating', 'plasteel-plating') }),
  weekly({ id: 'rivet-haul', name: 'Rivet Haul', brief: 'The flood barrier is held up by barge rivets, and someone wants them back. Twenty will do.', tier: 9, requires: [arrived, trained('salvage', 35)], objective: gather(20, 'hull-rivets') }),
  weekly({ id: 'mesh-haul', name: 'Mesh Haul', brief: 'Peel the mesh off the sprung cell doors before they are rehung.', tier: 10, requires: [arrived, trained('salvage', 44)], objective: gather(20, 'cell-mesh') }),
  weekly({ id: 'vault-haul', name: 'Vault Haul', brief: 'A week at the bottom of W1: crust, bloom, and whatever the vessel leaves behind.', tier: 12, requires: [arrived, trained('salvage', 50)], objective: gather(20, 'vault-residue', 'vault-bloom', 'vault-trace') }),
];
