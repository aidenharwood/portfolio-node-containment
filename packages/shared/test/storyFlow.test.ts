import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LAYOUT_SOURCES } from '../src/content/districts/layouts/index.ts';
import { DISTRICT_LAYOUT_SCHEMA } from '../src/world/layoutSchema.ts';
import { advanceQuest, buildGameContent, realignedProgress, awaitsContainment, creatureIdsForObjective, GAME_CONTENT, npcIdsForObjective, objectIdsForObjective, objectiveDistricts, selectEntryNode, SKILL_IDS, startQuest, storyLead, trackedQuest, type ConditionContext, type QuestEvent, type QuestLog, type QuestObjective, type QuestStateProbe, type SkillExperience } from '../src/index.ts';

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

const FATES = [
  { questId: 'the-keeper', stepId: 'keeper', nextStepId: 'kessel', creatureId: 'orchard-keeper', name: 'keeper', reporter: 'dr-kessel', told: ['dr-kessel', 'corporal-fenn'] },
  { questId: 'breach', stepId: 'brightly', nextStepId: 'mercer', creatureId: 'mr-brightly', name: 'brightly', reporter: 'agent-mercer', told: ['agent-mercer', 'liaison-vance', 'fixer-juno', 'tenant-roux'] },
  { questId: 'the-last-hymn', stepId: 'precentor', nextStepId: 'nakamura', creatureId: 'the-precentor', name: 'precentor', reporter: 'dr-nakamura', told: ['dr-nakamura', 'cantor-ysolde'] },
  { questId: 'the-review', stepId: 'warden', nextStepId: 'console', creatureId: 'warden-of-null', name: 'warden', reporter: null, told: ['captain-halloran'] },
] as const;

const flagsAfter = ({ questId, stepId, nextStepId }: (typeof FATES)[number], ...events: QuestEvent[]): string[] => {
  const quest = quests.get(questId);
  assert.ok(quest);
  const stepIndex = quest.steps.findIndex(({ id }) => id === stepId);
  let current = { ...startQuest(quest, probe).progress, stepIndex, stepId: stepId as string, objectiveProgress: [0, 0] };
  const flags: string[] = [];
  for (const event of events) {
    const advance = advanceQuest(quest, current, event, probe);
    current = { ...current, ...advance.progress, stepId: advance.progress.stepId ?? '', objectiveProgress: [...advance.progress.objectiveProgress] };
    for (const effect of advance.completedSteps.flatMap(({ onComplete }) => onComplete ?? [])) if (effect.type === 'setFlag') flags.push(effect.flag);
  }
  assert.equal(current.stepId, nextStepId);
  return flags;
};

const NOVICE = Object.fromEntries(SKILL_IDS.map((skill) => [skill, 0])) as unknown as SkillExperience;

const speaks = (npcId: string, flags: readonly string[], standing: ConditionContext['questStanding']): string => {
  const dialogue = GAME_CONTENT.dialogues.get(npcId);
  assert.ok(dialogue, npcId);
  const node = selectEntryNode(dialogue, { countItem: () => 0, questPoints: () => 0, skills: NOVICE, hasFlag: (flag) => flags.includes(flag), questStanding: standing });
  assert.ok(node, npcId + ' has nothing to say');
  return dialogue.nodes[node]?.text ?? '';
};

const storyReached = (questId: string): number => {
  const quest = quests.get(questId);
  return Math.max(story.indexOf(questId), ...(quest?.offerRequires ?? []).map(storyReached));
};

const havingDoneEverythingUpTo = (questId: string): ConditionContext['questStanding'] => (id) => ({ status: storyReached(id) <= story.indexOf(questId) ? 'completed' : 'notStarted' });

const upTo = (questId: string, stepId?: string): ConditionContext['questStanding'] => (id) => {
  const at = story.indexOf(id);
  if (id === questId) return stepId ? { status: 'active', stepId } : { status: 'completed' };
  return at >= 0 && at < story.indexOf(questId) ? { status: 'completed' } : { status: 'notStarted' };
};

for (const fate of FATES) {
  const { questId, creatureId, name, reporter, told, nextStepId } = fate;
  const [ended, contained] = [name + ':ended', name + ':contained'];

  test(`${creatureId} can be ended or contained, and the story knows which`, () => {
    assert.deepEqual(flagsAfter(fate, { type: 'defeated', creatureId, contained: false }), [ended]);
    assert.deepEqual(flagsAfter(fate, { type: 'defeated', creatureId, contained: true }, { type: 'contained', creatureId }), [contained]);
    assert.deepEqual(flagsAfter(fate, { type: 'defeated', creatureId, contained: true }), [contained]);
    const stepIndex = quests.get(questId)!.steps.findIndex(({ id }) => id === fate.stepId);
    assert.equal(awaitsContainment({ [questId]: { questId, status: 'active', stepIndex, objectiveProgress: [0, 0] } }, quests, creatureId), false);
  });

  test(`the journal names the Containment level ${creatureId} takes`, () => {
    const step = quests.get(questId)!.steps.find(({ id }) => id === fate.stepId);
    assert.ok(step?.journal.includes('Containment ' + creatures.get(creatureId)?.containment?.requiredLevel));
  });

  if (reporter) {
    test(`${reporter} reports on ${creatureId} with one true line, and an old save hears the usual one`, () => {
      const at = upTo(questId, nextStepId);
      const [whenEnded, whenContained, before] = [[ended], [contained], []].map((flags) => speaks(reporter, flags, at));
      assert.notEqual(whenEnded, whenContained);
      assert.equal(before, whenEnded);
    });
  }

  test(`people say what became of ${creatureId} once it has, and speak before it`, () => {
    for (const npcId of told) {
      const standing = havingDoneEverythingUpTo(questId);
      const [whenEnded, whenContained] = [speaks(npcId, [ended], standing), speaks(npcId, [contained], standing)];
      assert.notEqual(whenEnded, whenContained, npcId);
      assert.ok(speaks(npcId, [], standing) && speaks(npcId, [], () => ({ status: 'notStarted' })), npcId);
      assert.notEqual(speaks(npcId, [contained], () => ({ status: 'notStarted' })), whenContained, npcId);
    }
  });
}

test('Vale knows whether the Warden was locked up when the file is closed', () => {
  const at = upTo('end-of-file', 'vale');
  assert.match(speaks('sergeant-vale-null', ['warden:contained'], at), /locked up the Warden/);
  assert.equal(speaks('sergeant-vale-null', ['warden:ended'], at), speaks('sergeant-vale-null', [], at));
});

test('Halloran still speaks of the commendation, before it and after it', () => {
  const ended = havingDoneEverythingUpTo('end-of-file');
  const uncommended: ConditionContext['questStanding'] = (id) => (id === 'directorate-commendation' ? { status: 'notStarted' } : ended(id));
  for (const flags of [['warden:ended'], ['warden:contained']]) {
    assert.match(speaks('captain-halloran', flags, uncommended), /fifty quest points/);
    assert.match(speaks('captain-halloran', flags, ended), /commendation hangs/);
  }
});

test('every boss the story asks for that can be contained may be', () => {
  for (const quest of quests.values()) {
    if (quest.category !== 'main') continue;
    for (const step of quest.steps) {
      for (const objective of step.objectives) {
        if (objective.type !== 'defeat') continue;
        const creature = creatures.get(objective.creatureId);
        if (creature?.encounter && creature.containment) assert.ok(step.either, quest.id + '/' + step.id);
      }
    }
  }
});

test('a containment still counts as a defeat where only a defeat is asked for', () => {
  const quest = quests.get('off-the-books');
  assert.ok(quest);
  const stepIndex = quest.steps.findIndex(({ id }) => id === 'reruns');
  const advance = advanceQuest(quest, { questId: quest.id, status: 'active', stepIndex, objectiveProgress: [0] }, { type: 'defeated', creatureId: 'mr-brightly', contained: true }, probe);
  assert.deepEqual(advance.completedSteps.map(({ id }) => id), ['reruns']);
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

test('the salvage bell begins the story without displacing recruits already training', () => {
  const span = buildGameContent('span');
  const id = span.newCharacter.startingQuestId;
  assert.ok(id);
  const tutorial = span.quests.get(id);
  assert.ok(tutorial);
  const fresh = startQuest(tutorial, probe).progress;
  assert.equal(fresh.stepId, 'landing');
  const ring = advanceQuest(tutorial, fresh, { type: 'interactedWith', objectId: 'landing-bell' }, probe);
  assert.equal(ring.progress.stepId, 'vale');

  const old = { ...fresh, stepId: 'pistol', stepIndex: 5, objectiveProgress: [1, 0] };
  const resumed = realignedProgress(tutorial, old);
  assert.equal(tutorial.steps[resumed.stepIndex]?.id, 'pistol');
  assert.deepEqual(resumed.objectiveProgress, [1, 0]);
});

test('a recruit scans the Floodline ration terminal and draws equipment before entering W1', () => {
  const tutorial = quests.get(GAME_CONTENT.newCharacter.startingQuestId!)!;
  const fresh = startQuest(tutorial, probe).progress;
  const scan = advanceQuest(tutorial, fresh, { type: 'interactedWith', objectId: 'ration-terminal' }, probe);
  assert.equal(scan.progress.stepId, 'vale');
  const nia = advanceQuest(tutorial, scan.progress, { type: 'talkedTo', npcId: 'dr-nia' }, probe);
  assert.equal(nia.progress.stepId, 'kit');
  const kit = advanceQuest(tutorial, nia.progress, { type: 'talkedTo', npcId: 'tech-bo' }, probe);
  assert.equal(kit.progress.stepId, 'equip');
});

test('two dust and a kill cannot substitute for a live W1 capture', () => {
  const quest = quests.get('the-thirteenth-stroke')!;
  const stepIndex = quest.steps.findIndex(step => step.id === 'wisp');
  const stocked = {...probe, countItem: (id:string) => id === 'trace-dust' ? 2 : 0};
  const current = {...startQuest(quest,probe).progress, stepId:'wisp', stepIndex, objectiveProgress:[0,0]};
  const kill = advanceQuest(quest,current,{type:'defeated',creatureId:'well-echo'},stocked);
  assert.equal(kill.progress.stepId,'wisp');
  const substitute = advanceQuest(quest,kill.progress,{type:'contained',creatureId:'sim-wisp'},stocked);
  assert.equal(substitute.progress.stepId,'wisp');
  const caught = advanceQuest(quest,substitute.progress,{type:'contained',creatureId:'well-echo'},stocked);
  assert.equal(caught.progress.stepId,'seal');
});
