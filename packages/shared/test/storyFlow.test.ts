import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LAYOUT_SOURCES } from '../src/content/districts/layouts/index.ts';
import { DISTRICT_LAYOUT_SCHEMA } from '../src/world/layoutSchema.ts';
import { advanceQuest, awaitsContainment, creatureIdsForObjective, GAME_CONTENT, npcIdsForObjective, objectIdsForObjective, objectiveDistricts, startQuest, storyLead, trackedQuest, type QuestEvent, type QuestLog, type QuestObjective, type QuestStateProbe } from '../src/index.ts';

const { quests, npcs, creatures, districts, levels } = GAME_CONTENT;
const probe: QuestStateProbe = { countItem: () => 0, isEquipped: () => false, levelOf: () => 0 };
const done = (ids: readonly string[]): QuestLog => Object.fromEntries(ids.map((questId) => [questId, { questId, status: 'completed' as const, stepIndex: 0, objectiveProgress: [] }]));
const story = [...GAME_CONTENT.questlines.values()].filter(({ kind }) => kind === 'main').flatMap(({ questIds }) => questIds);

test('wherever the story stops between acts, the tracker names who carries it on', () => {
  const stops = story.slice(0, -1).filter((id) => !quests.get(id)?.followUpQuestId);
  assert.ok(stops.length >= 4);
  for (const id of stops) {
    const log = done(story.slice(0, story.indexOf(id) + 1));
    const next = story[story.indexOf(id) + 1];
    assert.equal(storyLead(log, quests, npcs)?.quest.id, next, id);
    assert.equal(trackedQuest(log, quests, id, npcs)?.quest.id, next, id);
  }
});

test('a side quest in hand stays tracked while the story waits, and the lead goes quiet once the story is under way', () => {
  const ended = done(story.slice(0, story.indexOf('paper-trail') + 1));
  const aside: QuestLog = { ...ended, heartbeat: { questId: 'heartbeat', status: 'active', stepIndex: 0, objectiveProgress: [0] } };
  assert.equal(trackedQuest(aside, quests, null, npcs)?.quest.id, 'heartbeat');
  assert.equal(storyLead(aside, quests, npcs)?.quest.id, 'harrow-call');
  assert.equal(storyLead({ ...ended, 'harrow-call': { questId: 'harrow-call', status: 'active', stepIndex: 0, objectiveProgress: [0] } }, quests, npcs), undefined);
  assert.equal(storyLead({}, quests, npcs), undefined);
  assert.equal(storyLead(done(story), quests, npcs), undefined);
});

test('an item that comes off a creature is looked for on that creature', () => {
  const found: QuestObjective[] = [];
  for (const quest of quests.values()) {
    for (const objective of quest.steps.flatMap(({ objectives }) => objectives)) {
      if (objective.type !== 'obtainItem' || !objective.from) continue;
      found.push(objective);
      for (const creatureId of objective.from) {
        const creature = creatures.get(creatureId);
        assert.ok([...(creature?.loot ?? []), ...(creature?.containment?.loot ?? [])].some(({ itemId }) => itemId === objective.itemId), quest.id + ': ' + creatureId + ' does not carry ' + objective.itemId);
      }
      assert.deepEqual(creatureIdsForObjective(objective), objective.from);
      assert.equal(objectIdsForObjective(objective, GAME_CONTENT.worldObjects, GAME_CONTENT.recipes).size, 0);
      assert.equal(npcIdsForObjective(objective, npcs, GAME_CONTENT.dialogues, GAME_CONTENT.shops).size, 0);
    }
  }
  assert.ok(found.length >= 3);
});

test('the map stops pointing at shops once the thing to equip is held', () => {
  const active = [{ objective: { type: 'equipItem', itemId: 'scrap-coil-pistol', label: '' } as const, progress: 0, goal: 1, done: false }];
  assert.ok(objectiveDistricts(active, GAME_CONTENT).size > 0);
  assert.equal(objectiveDistricts(active, GAME_CONTENT, () => true).size, 0);
});

const atBrightly = () => {
  const breach = quests.get('breach');
  assert.ok(breach);
  const stepIndex = breach.steps.findIndex(({ id }) => id === 'brightly');
  return { breach, progress: { ...startQuest(breach, probe).progress, stepIndex, stepId: 'brightly', objectiveProgress: [0, 0] } };
};

const flagsAfter = (...events: QuestEvent[]): string[] => {
  const { breach, progress } = atBrightly();
  let current = progress;
  const flags: string[] = [];
  for (const event of events) {
    const advance = advanceQuest(breach, current, event, probe);
    current = { ...current, ...advance.progress, stepId: advance.progress.stepId ?? '', objectiveProgress: [...advance.progress.objectiveProgress] };
    for (const effect of advance.completedSteps.flatMap(({ onComplete }) => onComplete ?? [])) if (effect.type === 'setFlag') flags.push(effect.flag);
  }
  assert.equal(current.stepId, 'mercer');
  return flags;
};

test('Mr Brightly can be ended or contained, and the story knows which', () => {
  const creatureId = 'mr-brightly';
  assert.deepEqual(flagsAfter({ type: 'defeated', creatureId, contained: false }), ['brightly:ended']);
  assert.deepEqual(flagsAfter({ type: 'defeated', creatureId, contained: true }, { type: 'contained', creatureId }), ['brightly:contained']);
  assert.deepEqual(flagsAfter({ type: 'defeated', creatureId, contained: true }), ['brightly:contained']);
  const { progress } = atBrightly();
  assert.equal(awaitsContainment({ breach: progress }, quests, creatureId), false);
});

test('a containment still counts as a defeat where only a defeat is asked for', () => {
  const quest = quests.get('off-the-books');
  assert.ok(quest);
  const stepIndex = quest.steps.findIndex(({ id }) => id === 'reruns');
  const advance = advanceQuest(quest, { questId: quest.id, status: 'active', stepIndex, objectiveProgress: [0] }, { type: 'defeated', creatureId: 'mr-brightly', contained: true }, probe);
  assert.deepEqual(advance.completedSteps.map(({ id }) => id), ['reruns']);
});

test('Agent Mercer says one thing about Mr Brightly, the true one', () => {
  const dialogue = GAME_CONTENT.dialogues.get('agent-mercer');
  const reports = dialogue?.entries.filter(({ conditions }) => conditions?.some((c) => c.type === 'questActive' && c.questId === 'breach' && c.stepId === 'mercer')) ?? [];
  assert.equal(reports.length, 2);
  for (const type of ['hasFlag', 'lacksFlag']) assert.equal(reports.filter(({ conditions }) => conditions?.some((c) => (c.type === 'hasFlag' || c.type === 'lacksFlag') && c.type === type && c.flag === 'brightly:contained')).length, 1);
});

const VECTORS: Readonly<Record<string, readonly [number, number]>> = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0], 'north-east': [1, -1], 'north-west': [-1, -1], 'south-east': [1, 1], 'south-west': [-1, 1] };

test('directions a quest gives are true on the map', () => {
  const squares = new Map([...districts.values()].flatMap((district) => (district.square ? [[district.name.replace(/^The /, ''), district.square] as const] : [])));
  squares.set('Site', [...districts.values()].find(({ id }) => id === 'site-kestrel')!.square!);
  squares.set('Lanes', squares.get('Harrow Lanes')!);
  squares.set('Alley', squares.get('Glasshouse Alley')!);
  const names = [...squares.keys()].sort((a, b) => b.length - a.length);
  const claim = new RegExp('\\b(' + names.join('|') + '), (?:due )?((?:north|south)(?:-(?:east|west))?|east|west) of (?:the )?(' + names.join('|') + ')', 'g');
  const checked: string[] = [];
  for (const quest of quests.values()) {
    for (const { journal } of quest.steps) {
      for (const [text, from, direction, to] of journal.matchAll(claim)) {
        const a = squares.get(from!)!;
        const b = squares.get(to!)!;
        const [dx, dy] = [a.column - b.column, a.row - b.row];
        const [vx, vy] = VECTORS[direction!]!;
        const cosine = (dx * vx + dy * vy) / (Math.hypot(dx, dy) * Math.hypot(vx, vy));
        checked.push(text);
        assert.ok(cosine > Math.cos(Math.PI / 6), quest.id + ': "' + text + '" is not true');
      }
    }
  }
  assert.ok(checked.length >= 12, checked.join(' / '));
});

test('people the story puts indoors are indoors', () => {
  const overworld = levels.get('overworld');
  for (const [npcId, areaId] of [['reprint-sola', 'glasshouse-bar'], ['reprint-marek', 'hallam-breakers'], ['archivist-okafor', 'rustwater-post'], ['reprint-yusuf', 'choir-chapel']] as const) {
    const at = overworld?.npcs.find((npc) => npc.npcId === npcId)?.position;
    const area = overworld?.areas.find(({ id }) => id === areaId)?.rect;
    assert.ok(at && area && at.x >= area.x && at.y >= area.y && at.x < area.x + area.width && at.y < area.y + area.height, npcId);
  }
});

test('people in Halcyon say what became of Mr Brightly, and only once it has', () => {
  for (const npcId of ['agent-mercer', 'liaison-vance', 'fixer-juno', 'tenant-roux']) {
    const dialogue = GAME_CONTENT.dialogues.get(npcId);
    const said = ['brightly:contained', 'brightly:ended'].map((flag) => dialogue?.entries.filter(({ conditions }) => conditions?.some((c) => c.type === 'hasFlag' && c.flag === flag) && conditions.some((c) => c.type === 'questCompleted' && c.questId === 'breach')) ?? []);
    assert.deepEqual(said.map(({ length }) => length), [1, 1], npcId);
    assert.notEqual(dialogue?.nodes[said[0]![0]!.node]?.text, dialogue?.nodes[said[1]![0]!.node]?.text, npcId);
    assert.ok(dialogue?.entries.some(({ conditions }) => !conditions?.length), npcId + ' has nothing to say before it');
  }
});

test('quest props in the wilds do not all stand on one spot', () => {
  const props = Object.values(LAYOUT_SOURCES).flatMap((source) => DISTRICT_LAYOUT_SCHEMA.parse(source).objects.filter(({ id, at }) => id.includes('-quest-') && 'room' in at && at.room === 'ground'));
  assert.ok(props.length >= 30);
  const spots = new Map<string, number>();
  for (const { at } of props) {
    if (!('dx' in at)) continue;
    const spot = Math.floor(at.dx / 4) + ',' + Math.floor(at.dy / 4);
    spots.set(spot, (spots.get(spot) ?? 0) + 1);
  }
  assert.ok(Math.max(...spots.values()) <= 3, JSON.stringify([...spots]));
});
