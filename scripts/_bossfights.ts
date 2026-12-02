import { Gameplay } from '../packages/server/src/gameplay/gameplay.ts';
import { createCharacterRecord } from '../packages/server/src/characters/characterFactory.ts';
import { GAME_CONTENT, addItem, createDefaultDraft, createStartingSkills, experienceForLevel, levelForExperience, tileKey, COMBAT_STYLE_INFO, maxIntegrityFor } from '../packages/shared/src/index.ts';
import { ladderArmourId, ladderWeaponId, MATERIAL_LADDER } from '../packages/shared/src/content/catalog/items.ts';
import { hitChance } from '../packages/shared/src/combat/combatMath.ts';
import { WEAPON_KIND_INFO } from '../packages/shared/src/combat/weapons.ts';

const C = GAME_CONTENT;
import { CombatController } from '../packages/server/src/gameplay/combatController.ts';
if (process.argv.includes('why=1')) { const orig = CombatController.prototype.sendHome; CombatController.prototype.sendHome = function (creature, level) { if (creature.definition.encounter) console.log('SENDHOME', creature.definition.id, 'pos', JSON.stringify(creature.position), 'home', JSON.stringify(creature.home), 'eng', creature.engagedWith, creature.engagedUntilTick, 'tgt', creature.targetId, new Error().stack.split('\n').slice(2, 4).join(' | ')); return orig.call(this, creature, level); }; }
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const RUNS = Number(args.runs ?? 20);
let seed = Number(args.seed ?? 11);
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const BOSSES = [
  { name: 'keeper', quest: 'the-keeper', step: 'keeper', creature: 'orchard-keeper', food: 'eel-pie' },
  { name: 'brightly', quest: 'breach', step: 'brightly', creature: 'mr-brightly', food: 'culture-cutlet' },
  { name: 'precentor', quest: 'the-last-hymn', step: 'precentor', creature: 'the-precentor', food: 'moss-pasty' },
  { name: 'warden', quest: 'the-review', step: 'warden', creature: 'warden-of-null', food: 'bloom-chowder' },
];
const story = [...C.questlines.values()].filter((q) => q.kind === 'main').flatMap((q) => q.questIds);
const LINE = { melee: ['baton', 'blade', 'maul'], ranged: ['pistol', 'carbine', 'rifle'], psionic: ['focus', 'resonator'] };
const rungAt = (level) => MATERIAL_LADDER.filter((r) => r.level <= level).at(-1);
function gear(style, level) {
  const rung = rungAt(level);
  const per = (kind) => { const w = C.items.get(ladderWeaponId(rung, kind))?.equipment; if (!w?.weapon) return 0; const rating = level + Object.values(w.stats).reduce((s, v) => s + (v ?? 0), 0); const max = 1 + Math.floor((rating * WEAPON_KIND_INFO[w.weapon.kind].damageScale) / 4); return (hitChance(rating, level) * (1 + max)) / 2 / w.weapon.speedTicks; };
  const kind = LINE[style].reduce((a, b) => (per(b) > per(a) ? b : a));
  return { primary: ladderWeaponId(rung, kind), ...Object.fromEntries(['head', 'torso', 'hands', 'legs', 'feet'].map((s) => [s, ladderArmourId(rung, COMBAT_STYLE_INFO[style].line, s)])) };
}
function findBoss(creatureId) {
  for (const level of C.levels.values()) for (const c of level.creatures ?? []) if (c.creatureId === creatureId) return { level, placement: c };
  throw new Error('no ' + creatureId);
}

function fight(boss, { style, level, policy, food, contLevel, research }) {
  const def = C.quests.get(boss.quest);
  const { level: lvl, placement } = findBoss(boss.creature);
  const gp = new Gameplay(C, { save: () => {}, findByName: () => null }, { tickMs: 300, autosaveIntervalMs: 1e9, random: rnd, combatRandom: rnd, gatheringRandom: rnd });
  let rec = createCharacterRecord({ ...createDefaultDraft(), name: 'Sim Operative' }, { id: 'c1', accountId: 'a1' }, C);
  const fort = levelForExperience(experienceForLevel(level) / 2);
  const skills = { ...createStartingSkills(), [COMBAT_STYLE_INFO[style].skill]: experienceForLevel(level), fortitude: experienceForLevel(fort), containment: experienceForLevel(contLevel), research: experienceForLevel(research) };
  let inv = { ...rec.inventory };
  inv = addItem(rec.inventory, C.items, boss.food, food).inventory;
  const quests = {};
  for (const q of story.slice(0, story.indexOf(boss.quest))) quests[q] = { questId: q, status: 'completed', stepIndex: 0, objectiveProgress: [] };
  quests[boss.quest] = { questId: boss.quest, status: 'active', stepIndex: def.steps.findIndex((s) => s.id === boss.step), stepId: boss.step, objectiveProgress: [0, 0] };
  rec = { ...rec, skills, equipment: gear(style, level), inventory: inv, quests, vitals: { ...rec.vitals, integrity: maxIntegrityFor(skills) } };
  const msgs = [];
  const player = gp.enterWorld(rec, { send: (m) => msgs.push(m), detach: () => {} });
  gp.teleport(player, { levelId: lvl.id, position: placement.position });
  const inst = gp.world.levelOf(player);
  const grid = inst.grid;
  const creature = [...inst.creatures.values()].find((c) => c.definition.id === boss.creature);
  const home = creature.position;
  let start;
  for (let r = 5; r < 9 && !start; r++) for (let dy = -r; dy <= r && !start; dy++) for (let dx = -r; dx <= r; dx++) { const q = { x: home.x + dx, y: home.y + dy }; if (Math.max(Math.abs(dx), Math.abs(dy)) === r && grid.isWalkable(q) && !inst.isSafe(q)) { start = q; break; } }
  gp.teleport(player, { levelId: lvl.id, position: start });
  const attack = (c) => gp.handle(player, { type: 'world.interact', targetKind: 'creature', instanceId: c.placement.instanceId, interactionIndex: 0 });
  attack(creature);
  const telegraphs = new Map(); let hazard = new Set();
  let tick = 0, eaten = 0, minFrac = 1, downs = 0, contained = false, killed = false, contained_tried = false, phases = [], lastAttackTarget = creature, dodges = 0, heldAt = null;
  const notices = new Set(); const dmg = {};
  for (; tick < 4000; tick++) {
    gp.tick();
    for (const m of msgs.splice(0)) {
      if (m.type === 'encounter.telegraph') telegraphs.set(m.mechanicId, { tiles: new Set(m.tiles.map(tileKey)), until: tick + m.windupTicks + 1 });
      if (m.type === 'encounter.resolved') telegraphs.delete(m.mechanicId);
      if (m.type === 'encounter.hazard') hazard = new Set(m.tiles.map(tileKey));
      if (m.type === 'encounter.phase') phases.push(tick);
      if (m.type === 'combat.hit' && m.targetId === player.entityId && m.damage > 0) { const a = inst.creatures.get(m.attackerId); const k = (a ? a.definition.id : String(m.attackerId)) + ':' + (m.mechanicId ?? m.style ?? '?'); dmg[k] = (dmg[k] ?? 0) + m.damage; }
      if (m.type === 'notice') { notices.add(m.text.slice(0, 90)); if (args.trace) console.log('NOTICE', tick, m.text); }
      if (m.type === 'combat.death' && m.entityId === creature.entityId) { if (m.containedBy) contained = true; else killed = true; }
    }
    for (const [k, t] of telegraphs) if (tick > t.until) telegraphs.delete(k);
    if (contained || killed) break;
    if (player.isIncapacitated) { downs++; break; }
    if (args.trace && (tick % 40 === 0 || (tick >= Number(args.from ?? 1e9) && tick <= Number(args.to ?? 0)))) { const adds = [...inst.creatures.values()].filter((c) => c.isAlive && c.transient).length; console.log('t', tick, 'boss', creature.integrity, creature.state, 'pos', JSON.stringify(creature.position), 'me', player.integrity, JSON.stringify(player.position), 'tgt', player.combatTargetId === creature.entityId ? 'boss' : player.combatTargetId, 'cont', player.containTargetId, 'held', player.heldFireOn, 'path', player.path.length, 'adds', adds, 'tele', telegraphs.size, 'haz', hazard.size); }
    minFrac = Math.min(minFrac, player.integrity / player.maxIntegrity);
    if (policy === 'killer' && player.heldFireOn === creature.entityId) heldAt = heldAt ?? tick;
    if (policy !== 'naive' && player.integrity < player.maxIntegrity * 0.45) {
      const slot = player.record.inventory.findIndex?.((s) => s?.itemId === boss.food) ?? -1;
      const slots = player.record.inventory.slots ?? player.record.inventory;
      const i = Array.isArray(slots) ? slots.findIndex((s) => s?.itemId === boss.food) : slot;
      if (i >= 0) { gp.handle(player, { type: 'inventory.use', slotIndex: i }); eaten++; }
    }
    const weak = player.heldFireOn === creature.entityId || (heldAt !== null && policy !== 'killer');
    if (player.heldFireOn === creature.entityId && heldAt === null) heldAt = tick;
    const containNow = () => { if (player.containTargetId !== creature.entityId) { gp.handle(player, { type: 'world.interact', targetKind: 'creature', instanceId: creature.placement.instanceId, interactionIndex: 1 }); if (args.trace) console.log('CONTAIN sent', tick, 'now', player.containTargetId, 'msgs', JSON.stringify(msgs.slice(-3)).slice(0, 300)); } };
    const dodging = ['smart', 'dodge'].includes(policy), adding = ['smart', 'adds'].includes(policy);
    if (dodging || adding) {
      const danger = new Set([...hazard]); for (const t of telegraphs.values()) for (const k of t.tiles) danger.add(k);
      if (dodging && danger.has(tileKey(player.position)) && player.path.length === 0) {
        let best = null;
        for (let r = 1; r <= 4 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const q = { x: player.position.x + dx, y: player.position.y + dy }; if (grid.isWalkable(q) && !danger.has(tileKey(q)) && !inst.isSafe(q)) { const d = Math.abs(q.x - creature.position.x) + Math.abs(q.y - creature.position.y); if (!best || d < best.d) best = { q, d }; } }
        if (best) { gp.handle(player, { type: 'world.walk', target: best.q }); dodges++; }
        continue;
      }
      if (weak && policy === 'killer') { if (player.finishingTargetId !== creature.entityId) attack(creature); continue; }
      if (weak) { if (player.path.length === 0) containNow(); continue; }
      const adds = [...inst.creatures.values()].filter((c) => c.isAlive && c.transient && c.targetId === player.entityId);
      const want = (adding ? adds[0] : undefined) ?? creature;
      if (player.path.length === 0 && (player.combatTargetId !== want.entityId)) { attack(want); }
    } else if (weak) containNow();
    else if (player.combatTargetId === null) attack(creature);
  }
  return { tick, contained, killed, down: downs > 0, eaten, minFrac, phases: phases.length, heldAt, dodges, notices: [...notices], dmg };
}

const styles = (args.styles ?? 'melee,ranged,psionic').split(',');
const policies = (args.policies ?? 'naive,smart').split(',');
const offset = Number(args.offset ?? 0);
for (const boss of BOSSES.filter((b) => !args.boss || args.boss.split(',').includes(b.name))) {
  const q = C.quests.get(boss.quest); const cr = C.creatures.get(boss.creature);
  const level = q.recommendedLevel + offset; const contLevel = Number(args.cont ?? cr.containment.requiredLevel); const research = Number(args.research ?? 1);
  for (const style of styles) for (const policy of policies) {
    const rs = []; for (let i = 0; i < RUNS; i++) rs.push(fight(boss, { style, level, policy, food: Number(args.food ?? 10), contLevel, research }));
    const n = (f) => rs.filter(f).length;
    const avg = (f) => (rs.reduce((s, r) => s + f(r), 0) / rs.length).toFixed(1);
    console.log(`${boss.name.padEnd(9)} L${level} cont${contLevel} ${style.padEnd(7)} ${policy.padEnd(5)} contained ${n((r) => r.contained)}/${RUNS} killed ${n((r) => r.killed)} down ${n((r) => r.down)} timeout ${n((r) => !r.contained && !r.killed && !r.down)} | ticks ${avg((r) => r.tick)} food ${avg((r) => r.eaten)} minHP ${avg((r) => r.minFrac * 100)}% dodges ${avg((r) => r.dodges)}`);
    if (args.verbose) console.log('   ', JSON.stringify(rs.slice(0, 2)));
    if (args.dmg) { const t = {}; for (const r of rs) for (const [k, v] of Object.entries(r.dmg)) t[k] = (t[k] ?? 0) + v / RUNS; console.log('    dmg', JSON.stringify(Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v)])))); }
  }
}
