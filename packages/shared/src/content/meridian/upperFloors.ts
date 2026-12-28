import type { CreatureDefinition, LootEntry } from '../../combat/creatures.ts';
import type { EncounterDefinition } from '../../combat/encounters.ts';
import { CURRENCY_ITEM_ID } from '../../economy/shop.ts';
import type { ItemId } from '../../ids.ts';
import { beast, killExperience, standardIntegrity, type Beast } from '../catalog/creatureKit.ts';

const drop = (itemId: ItemId, chance: number, count = 1): LootEntry => ({ itemId, count, chance });
const scrip = (count: number, chance = 0.4): LootEntry => drop(CURRENCY_ITEM_ID, chance, count);

const BOSS_EXPERIENCE_FACTOR = 2.5;

function boss(spec: Beast, toughness: number, respawnTicks: number, encounter: EncounterDefinition): CreatureDefinition {
  const integrity = Math.round(standardIntegrity(spec.level) * toughness);
  return { ...beast({ ...spec, integrity }), size: 2, experience: Math.round(killExperience(spec.level, integrity) * BOSS_EXPERIENCE_FACTOR), respawnTicks, encounter };
}

const LOW_FLOORS: readonly CreatureDefinition[] = [
  beast({
    id: 'duct-rat', name: 'Duct Rat', model: 'ductRat', level: 4, wander: 3,
    examine: 'It chewed through a power line once, and liked it. The plug on its tail still fits.',
    loot: [drop('copper-wire', 0.35), drop('rag-bundle', 0.3), scrip(2), drop('cable-tooth', 0.01)],
  }),
  beast({
    id: 'stray-hound', name: 'Stray Hound', model: 'strayHound', level: 6, guard: 'skirmisher', aggressive: true,
    examine: 'A guard unit nobody picked up at the end of the contract. It still walks its round, and you are on it.',
    loot: [drop('scrap-metal', 0.5), drop('silt-iron', 0.15), drop('induction-coil', 0.08), scrip(3), drop('contract-tag', 0.35)],
  }),
  beast({
    id: 'billing-turret', name: 'Final Reminder', model: 'needleTurret', level: 7, style: 'ranged', range: 4, projectile: 'dart', guard: 'skirmisher', wander: 1,
    examine: 'A desk turret from the billing floor. Every needle is stamped, dated and addressed.',
    loot: [drop('copper-wire', 0.4), drop('induction-coil', 0.12), scrip(4, 0.5), drop('final-demand', 0.01)],
  }),
  beast({
    id: 'signal-jay', name: 'Signal Jay', model: 'scrapMagpie', level: 8, style: 'ranged', range: 4, projectile: 'dart', wander: 2,
    examine: 'A patch jay that nested in an uplink. It throws other people’s passwords.',
    loot: [drop('trace-dust', 0.4), drop('copper-wire', 0.25), drop('culvert-trace', 0.15), scrip(4), drop('stolen-bud', 0.4)],
  }),
  beast({
    id: 'cable-mite', name: 'Cable Mite', model: 'cableMite', level: 10, aggressive: true, wander: 2,
    examine: 'Twelve metres of stolen cable, wound round something hungry.',
    loot: [drop('copper-wire', 0.6), drop('silt-iron', 0.3), drop('brass-fittings', 0.15), drop('induction-coil', 0.15), scrip(6), drop('linemans-treads', 0.01)],
  }),
  beast({
    id: 'parcel-wisp', name: 'Undelivered Parcel', model: 'parcelWisp', designation: 'MCP-012', level: 12, style: 'psionic', range: 3, projectile: 'pulse', guard: 'warden', wander: 2,
    examine: 'Return to sender, says the label. The sender’s address keeps changing to yours.',
    loot: [drop('culvert-trace', 0.4), drop('reed-bundle', 0.2), scrip(6)],
  }),
  beast({
    id: 'arrears-frame', name: 'Arrears Frame', model: 'riotFrame', level: 14, guard: 'bulwark', aggressive: true, wander: 1,
    examine: 'A restraint suit with a payment terminal where the face should be. It takes all major cards.',
    loot: [drop('silt-iron', 0.4), drop('brass-fittings', 0.3), drop('servo', 0.05), scrip(9, 0.5), drop('card-declined', 0.01)],
  }),
  beast({
    id: 'lamp-moth', name: 'Lamp Moth', model: 'lampMoth', designation: 'MCP-044', level: 15, style: 'ranged', range: 4, projectile: 'pulse', guard: 'warden',
    examine: 'It drinks light. Every dark sign in the district was somebody’s supper.',
    loot: [drop('reed-bundle', 0.3), drop('culvert-trace', 0.3), drop('brass-fittings', 0.2), scrip(8), drop('moth-wing-cloak', 0.01)],
  }),
  beast({
    id: 'night-porter', name: 'Night Porter', model: 'monitor', level: 17, style: 'psionic', range: 3, aggressive: true, wander: 2,
    examine: 'An orderly that took the night shift and never handed it back. It wheels an empty bed, and the bed is for you.',
    loot: [drop('copper-wire', 0.3), drop('culvert-trace', 0.3), drop('lab-culture', 0.15), scrip(9)],
  }),
];

const HIGH_FLOORS: readonly CreatureDefinition[] = [
  beast({
    id: 'sim-ghost', name: 'Idle Player', model: 'staticVeil', designation: 'C4-020', level: 20, style: 'psionic', range: 4, projectile: 'pulse', aggressive: true, wander: 2,
    examine: 'Somebody never logged out. The face is a loading screen, and it is nearly done.',
    loot: [drop('amber-trace', 0.35), drop('lab-culture', 0.2), scrip(11), drop('arcade-token', 0.6)],
  }),
  beast({
    id: 'repo-hound', name: 'Repo Hound', model: 'repoHound', level: 23, guard: 'skirmisher', aggressive: true,
    examine: 'Repossession on four legs. It has a photograph of you, and it has already smelled your door.',
    loot: [drop('heavy-scrap', 0.4), drop('bearing-steel', 0.25), drop('servo', 0.08), scrip(13), drop('repossession-order', 0.01)],
  }),
  beast({
    id: 'repo-handler', name: 'Repo Handler', model: 'processServer', level: 24, style: 'ranged', range: 4, projectile: 'dart', aggressive: true, wander: 1,
    examine: 'It holds the other end of the leash. The darts are for the owner.',
    loot: [drop('heavy-scrap', 0.35), drop('bearing-steel', 0.25), drop('servo', 0.08), scrip(13)],
  }),
  beast({
    id: 'riveter', name: 'Riveter', model: 'trainingDrone', level: 27, style: 'ranged', range: 4, projectile: 'bolt', guard: 'bulwark', aggressive: true, wander: 2,
    examine: 'It was sent up to stop the leaks. It has a very broad idea of a leak.',
    loot: [drop('heavy-scrap', 0.4), drop('bearing-steel', 0.3), drop('hull-plate', 0.08), scrip(15)],
  }),
  beast({
    id: 'steam-wraith', name: 'Steam Wraith', model: 'steamWraith', designation: 'W1-025', level: 26, style: 'psionic', range: 4, projectile: 'pulse', guard: 'warden', aggressive: true, wander: 2,
    examine: 'The boiler hand who shut the valve from the inside. The gauge in its chest is still climbing.',
    loot: [drop('amber-trace', 0.35), drop('lab-culture', 0.3), drop('bearing-steel', 0.15), scrip(15), drop('wraith-shroud', 0.008), drop('time-card', 0.6)],
  }),
  beast({
    id: 'night-hand', name: 'Night Hand', model: 'steamWraith', designation: 'W1-025', level: 26, style: 'psionic', range: 4, projectile: 'pulse', guard: 'warden', wander: 2,
    examine: 'One of the crew that never clocked off. It nods to you, and goes back to a valve that is not there.',
    loot: [drop('amber-trace', 0.35), drop('bearing-steel', 0.25), scrip(15), drop('time-card', 0.6)],
  }),
  { ...beast({
    id: 'rebar-brute', name: 'Rebar Brute', model: 'rebarBrute', level: 29, guard: 'bulwark', aggressive: true, wander: 1,
    examine: 'Block 7 was demolished with the tenants’ committee inside. The committee voted to carry on.',
    loot: [drop('heavy-scrap', 0.6), drop('bearing-steel', 0.35), drop('hull-plate', 0.1), scrip(18, 0.5), drop('committee-badge', 1), drop('load-bearing', 0.008)],
  }), size: 2 },
  beast({
    id: 'hollow-tenant', name: 'Thirteenth Tenant', model: 'hollowTenant', designation: 'B12-013', level: 32, style: 'psionic', range: 4, projectile: 'pulse', aggressive: true, wander: 2,
    examine: 'It has a key to every flat in the city. It is only waiting for the one with your name on it.',
    loot: [drop('hull-trace', 0.35), drop('tide-weed', 0.25), drop('amber-trace', 0.3), scrip(20), drop('tenants-coat', 0.008)],
  }),
  beast({
    id: 'bailiff', name: 'Bailiff', model: 'bailiff', level: 35, guard: 'bulwark', aggressive: true, wander: 1,
    examine: 'It reads you the notice in full before it swings. The law is very clear about the notice.',
    loot: [drop('hull-plate', 0.4), drop('hull-rivets', 0.3), drop('gyro-stabiliser', 0.06), scrip(26, 0.5), drop('bailiffs-stamp', 0.008), drop('block-seven-lease', 0.35)],
  }),
  beast({
    id: 'process-server', name: 'Process Server', model: 'processServer', level: 34, style: 'ranged', range: 5, projectile: 'dart', guard: 'warden', aggressive: true, wander: 1,
    examine: 'You have been served, it says, and reloads. It counts anything above the knee.',
    loot: [drop('hull-plate', 0.35), drop('tide-weed', 0.25), drop('hull-rivets', 0.2), scrip(23)],
  }),
  beast({
    id: 'redacted-clerk', name: 'Redacted Clerk', model: 'redaction', designation: 'MCP-038', level: 38, style: 'psionic', range: 4, projectile: 'pulse', guard: 'warden', aggressive: true, wander: 1,
    examine: 'A personnel file with everything struck out except the eyes. It is reading you in return.',
    loot: [drop('hull-trace', 0.4), drop('hull-rivets', 0.25), drop('red-trace', 0.08), scrip(26)],
  }),
  beast({
    id: 'call-screener', name: 'Call Screener', model: 'needleTurret', level: 39, style: 'ranged', range: 5, projectile: 'bolt', guard: 'warden', aggressive: true, wander: 1,
    examine: 'Your call is important to it. It has you in its sights, and in the queue.',
    loot: [drop('hull-plate', 0.35), drop('hull-rivets', 0.3), drop('directorate-salvage', 0.1), scrip(28)],
  }),
  beast({
    id: 'breaker-frame', name: 'Breaker Frame', model: 'riotFrame', level: 42, guard: 'bulwark', aggressive: true, wander: 1,
    examine: 'It was built to open doors. Nobody told it that some of the doors were people.',
    loot: [drop('directorate-salvage', 0.35), drop('cell-mesh', 0.25), drop('hull-rivets', 0.3), scrip(32, 0.5), drop('door-policy', 0.008)],
  }),
  beast({
    id: 'loss-adjuster', name: 'Loss Adjuster', model: 'longAssessor', level: 44, style: 'ranged', range: 5, projectile: 'tracer', guard: 'skirmisher', aggressive: true, wander: 1,
    examine: 'It works out what something is worth by taking it away. It is adjusting you now.',
    loot: [drop('directorate-salvage', 0.35), drop('cell-mesh', 0.25), drop('red-moss', 0.2), scrip(33)],
  }),
  beast({
    id: 'carrier-wave', name: 'Carrier Wave', model: 'staticVeil', designation: 'MCP-046', level: 46, style: 'psionic', range: 5, projectile: 'pulse', aggressive: true, wander: 2,
    examine: 'Every call this relay ever carried, arriving at once. One of the voices is yours, and it is asking for help.',
    loot: [drop('red-trace', 0.4), drop('red-moss', 0.25), drop('cell-mesh', 0.2), drop('vault-trace', 0.05), scrip(34)],
  }),
];

const BOSSES: readonly CreatureDefinition[] = [
  boss({
    id: 'lift-knocker', name: 'The Knocker', model: 'liftKnocker', designation: 'B12-LIFT', level: 18, guard: 'bulwark', aggressive: true, wander: 1, accuracy: 13,
    examine: 'The old Block 12 lift, welded shut with somebody still in it. It has learned to climb without the cable.',
    loot: [drop('silt-iron', 1, 3), drop('brass-fittings', 0.6, 2), drop('heavy-scrap', 0.4, 2), drop('servo', 0.2), scrip(60, 0.9), drop('knockers-gauntlets', 0.04)],
  }, 2.6, 300, {
    mechanics: [
      { kind: 'telegraph', id: 'doors-closing', shape: 'line', reach: 4, windupTicks: 4, cooldownTicks: 16, style: 'melee', accuracy: 14, maxHit: 13 },
      { kind: 'telegraph', id: 'overload', shape: 'body', reach: 1, windupTicks: 5, cooldownTicks: 22, style: 'melee', accuracy: 15, maxHit: 14 },
      { kind: 'summon', id: 'passengers', creatureId: 'duct-rat', count: 2, everyTicks: 40, maxAlive: 3 },
    ],
    phases: [{ belowIntegrity: 0.5, announce: 'The welds split. Something in the car presses every button at once.', enables: ['passengers'] }],
  }),
  { ...boss({
    id: 'night-foreman', name: 'The Night Foreman', model: 'steamWraith', designation: 'W1-061', level: 28, style: 'psionic', range: 4, projectile: 'pulse', guard: 'warden', wander: 1,
    examine: 'He has a clipboard made of steam. Nobody goes home until the gauge says tomorrow.',
    loot: [drop('bearing-steel', 1, 3), drop('amber-trace', 0.7, 3), drop('servo', 0.3), scrip(110, 0.9), drop('foremans-whistle', 0.04)],
  }, 2.2, 300, {
    mechanics: [
      { kind: 'telegraph', id: 'vent', shape: 'ring', reach: 2, windupTicks: 4, cooldownTicks: 18, style: 'psionic', accuracy: 22, maxHit: 15 },
      { kind: 'telegraph', id: 'scald', shape: 'circleOnTarget', reach: 1, windupTicks: 4, cooldownTicks: 22, style: 'psionic', accuracy: 22, maxHit: 14 },
      { kind: 'summon', id: 'overtime', creatureId: 'steam-wraith', count: 1, everyTicks: 60, maxAlive: 2 },
    ],
    phases: [{ belowIntegrity: 0.5, announce: 'The Night Foreman blows into his hands. “All of you,” he says. “Back on.”', enables: ['overtime'] }],
  }), size: 1 },
  boss({
    id: 'committee-chair', name: 'The Chair', model: 'rebarBrute', designation: 'B7-001', level: 30, guard: 'bulwark', wander: 1, accuracy: 24,
    examine: 'Chair of the Block 7 Tenants’ Committee, eighty years in office. He does not recognise you.',
    loot: [drop('heavy-scrap', 1, 4), drop('hull-plate', 0.7, 3), drop('bearing-steel', 0.6, 2), scrip(130, 0.9), drop('point-of-order', 0.04)],
  }, 2.2, 300, {
    mechanics: [
      { kind: 'telegraph', id: 'gavel', shape: 'circleOnTarget', reach: 1, windupTicks: 4, cooldownTicks: 16, style: 'melee', accuracy: 24, maxHit: 17 },
      { kind: 'telegraph', id: 'order', shape: 'cone', reach: 3, windupTicks: 5, cooldownTicks: 24, style: 'melee', accuracy: 24, maxHit: 18 },
    ],
    phases: [{ belowIntegrity: 0.5, announce: 'The Chair brings down the gavel. “Order,” he says. The ceiling listens.', attack: { style: 'melee', accuracy: 58, maxHit: 11, range: 1, speedTicks: 5 }, enables: [] }],
  }),
  boss({
    id: 'the-landlord', name: 'The Landlord', model: 'landlord', designation: 'MCP-001', level: 50, style: 'psionic', range: 5, projectile: 'pulse', guard: 'warden', aggressive: true, wander: 1,
    examine: 'Every lease in New Meridian is signed by the same hand. This is the hand, and what it grew into.',
    loot: [drop('red-trace', 0.8, 3), drop('directorate-salvage', 0.8, 3), drop('vault-residue', 0.5, 2), drop('vault-trace', 0.4, 2), scrip(400, 0.95), drop('master-key', 0.04), drop('standing-charge', 0.03)],
  }, 2, 500, {
    mechanics: [
      { kind: 'telegraph', id: 'final-notice', shape: 'circleOnTarget', reach: 1, windupTicks: 4, cooldownTicks: 16, style: 'psionic', accuracy: 38, maxHit: 19 },
      { kind: 'telegraph', id: 'eviction', shape: 'cone', reach: 4, windupTicks: 4, cooldownTicks: 22, style: 'melee', accuracy: 38, maxHit: 22 },
      { kind: 'telegraph', id: 'lock-up', shape: 'ring', reach: 2, windupTicks: 5, cooldownTicks: 28, style: 'psionic', accuracy: 38, maxHit: 20 },
      { kind: 'summon', id: 'enforcement', creatureId: 'bailiff', count: 1, everyTicks: 70, maxAlive: 2 },
      { kind: 'hazard', id: 'meters', hazard: 'static', seedTiles: 3, spreadEveryTicks: 8, damagePerTick: 2, maxTiles: 20 },
      { kind: 'enrage', id: 'backdated', afterTicks: 260, speedFactor: 1.4 },
    ],
    phases: [
      { belowIntegrity: 0.66, announce: 'The Landlord turns a key in the air. Somewhere below, a bailiff starts up the stairs.', enables: ['enforcement'] },
      { belowIntegrity: 0.33, announce: 'The Landlord cuts the power. Every meter in the city runs backwards.', attack: { style: 'melee', accuracy: 96, maxHit: 14, range: 1, speedTicks: 4 }, enables: ['meters'] },
    ],
  }),
];

export const UPPER_FLOOR_CREATURES: readonly CreatureDefinition[] = [...LOW_FLOORS, ...HIGH_FLOORS, ...BOSSES];
