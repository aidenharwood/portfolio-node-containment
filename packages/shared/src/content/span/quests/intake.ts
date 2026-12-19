import type { DialogueDefinition, DialogueNode } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import type { QuestlineDefinition } from '../../../quests/questline.ts';
import type { Condition } from '../../../rules/conditions.ts';
import { studiedFlag } from '../../../combat/study.ts';
import { CLEARANCE_INTAKE } from '../lifts.ts';

export const TUTORIAL_QUEST_ID = 'report-for-intake';
export const COMMONS_QUEST_ID = 'commons-rounds';
export const CRAFT_QUEST_ID = 'make-do';
export const OATH_QUEST_ID = 'the-oath';
export const INTAKE_TRAINING_QUEST_IDS = [TUTORIAL_QUEST_ID, COMMONS_QUEST_ID, CRAFT_QUEST_ID, OATH_QUEST_ID] as const;

const PLATED_NOTES = 'intake:plated-notes';

const at = (questId: string, stepId?: string): Condition[] => [{ type: 'questActive', questId, ...(stepId ? { stepId } : {}) }];
const tut = (stepId: string): Condition[] => at(TUTORIAL_QUEST_ID, stepId);
const rounds = (stepId: string): Condition[] => at(COMMONS_QUEST_ID, stepId);
const craft = (stepId: string): Condition[] => at(CRAFT_QUEST_ID, stepId);
const oath = (stepId: string): Condition[] => at(OATH_QUEST_ID, stepId);
const trail = (stepId: string): Condition[] => at('paper-trail', stepId);
const say = (text: string, next: string | null = null): DialogueNode => ({ speaker: 'npc', text, next });
const bye = { text: 'Goodbye.', next: null };

export const INTAKE_QUESTS: readonly QuestDefinition[] = [
  {
    id: TUTORIAL_QUEST_ID,
    name: 'Thirty Bells Below',
    stepsAddedBeforeStepIds: 1,
    category: 'tutorial',
    summary: 'Fished out of the lock at dawn, you hear a bell beneath the boards. Earn a salvage licence and find out what the harbour is keeping.',
    steps: [
      {
        id: 'landing',
        journal: 'You wake between the funnels of a grounded tug at Bellwater Lock. Ring the bronze Salvage Bell beside you to call the pilot.',
        fieldNote: 'Click the bell to walk over and ring it. Drag to look around. Right-click an object for more actions.',
        objectives: [{ type: 'interactWith', objectId: 'landing-bell', label: 'Ring the Salvage Bell' }],
      },
      { id: 'vale', journal: 'Walk north between the red funnels to Sergeant Vale inside the Pilot House.', fieldNote: 'Click ground to walk or click Vale to approach and talk. Drag to turn the camera.', objectives: [{ type: 'talkTo', npcId: 'sergeant-vale', label: 'Report to Sergeant Vale' }], onComplete: [{ type: 'giveItem', itemId: 'meridian-scrip', count: 30 }] },
      {
        id: 'kit',
        journal: 'Draw your issue kit from Armourer Kade in the Salvage Works.',
        fieldNote: 'Follow the route around to the south door. Pinch or scroll to zoom. Open Map beside the minimap.', objectives: [{ type: 'talkTo', npcId: 'armourer-kade', label: 'Draw kit from Armourer Kade' }],
        onComplete: [{ type: 'giveItem', itemId: 'scrap-shock-baton' }, { type: 'giveItem', itemId: 'scrap-coil-pistol' }, { type: 'giveItem', itemId: 'scrap-psi-focus' }, { type: 'giveItem', itemId: 'scrap-carapace' }],
      },
      { id: 'equip', journal: 'Equip your scrap shock baton and wear your scrap carapace.', fieldNote: 'In Inventory, click the baton to Wield and the carapace to Wear. Changing weapons returns the old one to your pack.', objectives: [{ type: 'equipItem', itemId: 'scrap-shock-baton', label: 'Equip the shock baton' }, { type: 'equipItem', itemId: 'scrap-carapace', label: 'Wear the carapace' }] },
      {
        id: 'drone',
        journal: 'Melee. Beat a training drone with the baton in the Dry Dock, south of the lock.',
        fieldNote: 'Click a drone in the orange bay to attack automatically. Melee beats ranged. Walk away to break off.', objectives: [{ type: 'defeat', creatureId: 'training-drone', count: 1, style: 'melee', label: 'Defeat a training drone in melee' }],
        onComplete: [{ type: 'grantExperience', skill: 'closeQuarters', amount: 30 }, { type: 'grantExperience', skill: 'fortitude', amount: 20 }],
      },
      { id: 'brandt', journal: 'Report to Range Master Brandt by the Dry Dock gate.', fieldNote: 'Fights train your weapon skill and Fortitude. Open Skills and select a skill to see its unlocks.', objectives: [{ type: 'talkTo', npcId: 'range-master-brandt', label: 'Report to Range Master Brandt' }] },
      {
        id: 'pistol',
        journal: 'Ranged. Equip the coil pistol and drop an echo decoy from range in the Dry Dock.',
        fieldNote: 'Wield the pistol and attack in the blue bay. Ranged beats psionic. Keep the target in sight.', objectives: [{ type: 'equipItem', itemId: 'scrap-coil-pistol', label: 'Equip the coil pistol' }, { type: 'defeat', creatureId: 'echo-decoy', count: 1, style: 'ranged', label: 'Defeat an echo decoy with the pistol' }],
        onComplete: [{ type: 'grantExperience', skill: 'marksmanship', amount: 30 }, { type: 'grantExperience', skill: 'fortitude', amount: 10 }],
      },
      {
        id: 'study',
        journal: 'Study a plated drone in the Dry Dock. Return to Range Master Brandt and show her your notes.',
        fieldNote: 'Right-click a plated drone and choose Study. Check the Bestiary for weaknesses. Show Brandt your notes.', objectives: [{ type: 'signal', signal: PLATED_NOTES, npcId: 'range-master-brandt', label: 'Study a plated drone and show Brandt' }],
      },
      {
        id: 'focus',
        journal: 'Psionics. Equip the psi focus and put down a plated drone with it.',
        fieldNote: 'Use the focus in the violet bay. Psionic beats melee. Check Loadout for gear and Dossier for its effect on your stats.', objectives: [{ type: 'equipItem', itemId: 'scrap-psi-focus', label: 'Equip the psi focus' }, { type: 'defeat', creatureId: 'plated-drone', count: 1, style: 'psionic', label: 'Defeat a plated drone with the focus' }],
        onComplete: [{ type: 'grantExperience', skill: 'psionics', amount: 30 }, { type: 'grantExperience', skill: 'fortitude', amount: 10 }],
      },
      {
        id: 'wisp',
        journal: 'Weaken a sim-wisp in the Dry Dock, then choose Contain before it dies. Pick up two trace dust.',
        fieldNote: 'Find the amber ring. Watch for the Contain prompt. Right-click the weakened wisp and choose Contain, then click the dust.', objectives: [{ type: 'contain', creatureId: 'sim-wisp', count: 1, label: 'Contain a sim-wisp' }, { type: 'obtainItem', itemId: 'trace-dust', count: 2, label: 'Pick up trace dust', from: ['sim-wisp'] }],
        onComplete: [{ type: 'grantExperience', skill: 'containment', amount: 50 }],
      },
      { id: 'debrief', journal: 'Report back to Sergeant Vale in the Pilot House.', fieldNote: 'Open Journal to review your orders. Track a quest to switch the route and objective markers.', objectives: [{ type: 'talkTo', npcId: 'sergeant-vale', label: 'Report to Sergeant Vale' }] },
    ],
    rewards: [{ type: 'giveItem', itemId: 'meridian-scrip', count: 40 }, { type: 'grantExperience', skill: 'fortitude', amount: 30 }],
    rewardSummary: ['40 Scrip', '30 Fortitude XP'],
    followUpQuestId: COMMONS_QUEST_ID,
  },
  {
    id: COMMONS_QUEST_ID,
    name: 'The Floating Market',
    category: 'main',
    questPoints: 0,
    summary: 'Lantern Quay keeps the lock fed, stocked and moving. Learn where everything is before anyone sends you anywhere.',
    steps: [
      { id: 'mess', journal: 'Get something hot from Tavi Rahman in the Eel House, Lantern Quay, south of the lock.', fieldNote: 'Type /help in chat for channels and whispers. Right-click another recruit to invite them to a party.', objectives: [{ type: 'talkTo', npcId: 'cook-tavi', label: 'Talk to Tavi Rahman' }], onComplete: [{ type: 'giveItem', itemId: 'noodle-bowl' }] },
      { id: 'eat', journal: 'Eat the bowl of noodles. Food puts back integrity the dock took off you.', fieldNote: 'Click the bowl in Inventory. Food restores integrity. Rest between fights to recover without using supplies.', objectives: [{ type: 'useItem', itemId: 'noodle-bowl', label: 'Eat the noodles' }], onComplete: [{ type: 'grantExperience', skill: 'biochemistry', amount: 20 }] },
      { id: 'okonkwo', journal: 'Report to Quartermaster Okonkwo at the Fish Exchange.', fieldNote: 'Sell spare loot for scrip. Keep your weapons and leave room in your pack for supplies.', objectives: [{ type: 'talkTo', npcId: 'quartermaster-okonkwo', label: 'Talk to Quartermaster Okonkwo' }] },
      {
        id: 'rounds',
        journal: 'Do the rounds of Lantern Quay: open a storage locker, read the contract board, look over the exchange, board the tram at Lantern Quay Station, and see Medic Sauer in the Clinic.',
        fieldNote: 'Lockers share stock. Contracts pay for daily and weekly jobs. Place orders at the exchange and collect at mailboxes. Visit stations on foot to unlock return trips.', objectives: [
          { type: 'interactWith', objectId: 'storage-locker', label: 'Open a storage locker' },
          { type: 'interactWith', objectId: 'contract-board', label: 'Read the contract board' },
          { type: 'interactWith', objectId: 'exchange-post', label: 'Look over the exchange' },
          { type: 'interactWith', objectId: 'tram-car-door', label: 'Board the tram at the station' },
          { type: 'talkTo', npcId: 'medic-sauer', label: 'See Medic Sauer' },
        ],
      },
      { id: 'eel', journal: 'Buy a basin eel from Tavi at the Eel House. You will cook it yourself.', fieldNote: 'Talk to Tavi and open the shop. Buy one raw basin eel and keep it for the cooking lesson.', objectives: [{ type: 'obtainItem', itemId: 'basin-eel', count: 1, label: 'Buy a basin eel' }] },
    ],
    rewards: [{ type: 'giveItem', itemId: 'meridian-scrip', count: 30 }],
    rewardSummary: ['30 Scrip'],
    followUpQuestId: CRAFT_QUEST_ID,
  },
  {
    id: CRAFT_QUEST_ID,
    name: 'Salt and Scrap',
    category: 'main',
    questPoints: 0,
    summary: 'Scrap issue only until you have earned better. Technician Oduya would like you to start earning it: gather, refine, build, mix and cook.',
    steps: [
      { id: 'oduya', journal: 'See Technician Oduya in the Net Loft, Lantern Quay.', fieldNote: 'Right-click an item and choose Sources to find supplies. Check recipes before spending stock.', objectives: [{ type: 'talkTo', npcId: 'technician-oduya', label: 'Talk to Technician Oduya' }] },
      {
        id: 'gather',
        journal: 'Gather round Kestrel Lake, east of the lock: scrap metal off a scrap pile, greens off the allotment bed, and trace dust off a faint trace.',
        fieldNote: 'Work a pile, a bed and a faint trace. Depleted nodes refill. Sampling trains Research, picking greens trains Biochemistry.', objectives: [
          { type: 'gather', itemId: 'scrap-metal', count: 2, label: 'Salvage scrap metal' },
          { type: 'gather', itemId: 'allotment-greens', count: 2, label: 'Pick allotment greens' },
          { type: 'gather', itemId: 'trace-dust', count: 1, label: 'Sample a faint trace' },
        ],
      },
      { id: 'refine', journal: 'Refine your scrap metal into scrap plating at the refinery in the Net Loft.', fieldNote: 'Choose scrap plating at the refinery. Two scrap metal make one plate. Stay until the work finishes.', objectives: [{ type: 'craft', itemId: 'scrap-plating', count: 1, label: 'Refine scrap plating' }] },
      {
        id: 'fabricate',
        journal: 'Assemble a pair of scrap gauntlets from the plating at the fabricator, and put them on.',
        fieldNote: 'Select scrap gauntlets at the fabricator. Wear them from Inventory. Higher Engineering unlocks stronger gear.', objectives: [{ type: 'craft', itemId: 'scrap-gauntlets', count: 1, label: 'Assemble scrap gauntlets' }, { type: 'equipItem', itemId: 'scrap-gauntlets', label: 'Wear the gauntlets' }],
      },
      { id: 'synthesise', journal: 'Synthesise a greens poultice from two greens and a trace dust at the synthesiser.', fieldNote: 'Combine two greens and one trace dust. Keep the poultice for a quick heal in combat.', objectives: [{ type: 'craft', itemId: 'greens-poultice', count: 1, label: 'Synthesise a greens poultice' }] },
      { id: 'cook', journal: 'Cook your basin eel on the cooker in the Eel House.', fieldNote: 'Choose smoked eel at the Eel House cooker. If you lost the raw eel, buy another from Tavi.', objectives: [{ type: 'craft', itemId: 'smoked-eel', count: 1, label: 'Cook a smoked eel' }] },
    ],
    rewards: [
      { type: 'giveItem', itemId: 'meridian-scrip', count: 40 },
      { type: 'grantExperience', skill: 'salvage', amount: 20 },
      { type: 'grantExperience', skill: 'refining', amount: 20 },
      { type: 'grantExperience', skill: 'engineering', amount: 20 },
      { type: 'grantExperience', skill: 'biochemistry', amount: 20 },
    ],
    rewardSummary: ['40 Scrip', '20 Salvage XP', '20 Refining XP', '20 Engineering XP', '20 Biochemistry XP'],
    followUpQuestId: OATH_QUEST_ID,
  },
  {
    id: OATH_QUEST_ID,
    name: 'The Salvage Oath',
    category: 'main',
    questPoints: 0,
    summary: 'Fed, kitted and shown round. All that is left is your file and the oath.',
    steps: [
      { id: 'file', journal: 'Collect your personnel file from Registrar Lune in the Tide Archive.', fieldNote: 'Check the journal for requirements and rewards. Side jobs can take you off the main route.', objectives: [{ type: 'talkTo', npcId: 'registrar-lune', label: 'See Registrar Lune' }] },
      { id: 'oath', journal: 'Report back to Sergeant Vale and swear the oath.', fieldNote: 'The oath grants clearance. Return to the Tide Archive after speaking to Vale to learn what the lift now opens.', objectives: [{ type: 'talkTo', npcId: 'sergeant-vale', label: 'Swear the oath' }] },
    ],
    rewards: [
      { type: 'giveItem', itemId: 'meridian-scrip', count: 50 },
      { type: 'setFlag', flag: CLEARANCE_INTAKE },
      { type: 'notify', text: 'Operative, Intake Cohort 41. Your file has a field Registrar Lune would not explain.' },
    ],
    rewardSummary: ['50 Scrip', 'Clearance for The Undertow'],
    followUpQuestId: 'paper-trail',
  },
  {
    id: 'paper-trail',
    name: 'The Drowned Ledger',
    category: 'main',
    summary: 'Your personnel file has a field marked PREVIOUS INTAKE. It is filled in.',
    steps: [
      { id: 'lune', journal: 'Ask Registrar Lune about the PREVIOUS INTAKE field on your file.', fieldNote: 'Ask Lune about the extra entry. Watch for new dialogue options as your orders change.', objectives: [{ type: 'talkTo', npcId: 'registrar-lune', label: 'Ask Registrar Lune' }] },
      { id: 'descend', journal: 'Take the Pump House lift down to The Undertow and find the Processing Hall.', fieldNote: 'Use the lift in the Pump House. Follow the route on B1. The same lift takes you back to the surface.', objectives: [{ type: 'enterArea', districtId: 'kestrel-intake', areaId: 'processing', label: 'Reach the Processing Hall' }] },
      { id: 'hask', journal: 'Talk to Processing Officer Hask.', fieldNote: 'Check your integrity before leaving the safe hall. If you fall, medical returns you to safety with your kit.', objectives: [{ type: 'talkTo', npcId: 'officer-hask', label: 'Talk to Officer Hask' }] },
      { id: 'roster', journal: 'Read the open file in the Roster, in the Print Room.', fieldNote: 'Avoid marked ground before a boss strike lands. In multi-combat areas several enemies can attack at once.', objectives: [{ type: 'interactWith', objectId: 'the-roster', label: 'Read the Roster' }], onComplete: [{ type: 'grantExperience', skill: 'research', amount: 120 }] },
      { id: 'vale', journal: 'Go back up and ask Sergeant Vale what REISSUED means.', fieldNote: 'Take the lift up. Beyond Kestrel, look for outposts to restock and stations to shorten the trip home.', objectives: [{ type: 'talkTo', npcId: 'sergeant-vale', label: 'Confront Sergeant Vale' }] },
    ],
    rewards: [
      { type: 'giveItem', itemId: 'meridian-scrip', count: 120 },
      { type: 'grantExperience', skill: 'research', amount: 200 },
      { type: 'grantExperience', skill: 'containment', amount: 150 },
      { type: 'notify', text: 'Vale says the answer lies spinward, round the Massif. Harrowgate, over the Seam, has asked for help with Site Orchard.' },
    ],
    rewardSummary: ['120 Scrip', '200 Research XP', '150 Containment XP'],
  },
];

export const INTAKE_QUESTLINES: readonly QuestlineDefinition[] = [
  { id: 'act-one-intake', name: 'Act I · The Undertow', kind: 'main', summary: 'A drowned crew answers the salvage bell at Bellwater Lock.', questIds: [...INTAKE_TRAINING_QUEST_IDS, 'paper-trail'] },
];

export const INTAKE_DIALOGUES: readonly DialogueDefinition[] = [
  {
    id: 'sergeant-vale',
    entries: [
      { node: 'bell', conditions: tut('landing') },
      { node: 'welcome', conditions: tut('vale') },
      { node: 'yard', conditions: tut('kit') },
      { node: 'yard', conditions: tut('equip') },
      { node: 'yard', conditions: tut('drone') },
      { node: 'brandt', conditions: tut('brandt') },
      { node: 'brandt', conditions: tut('pistol') },
      { node: 'brandt', conditions: tut('study') },
      { node: 'brandt', conditions: tut('focus') },
      { node: 'brandt', conditions: tut('wisp') },
      { node: 'debrief', conditions: tut('debrief') },
      { node: 'oath', conditions: oath('oath') },
      { node: 'reissued', conditions: trail('vale') },
      { node: 'commons', conditions: at(COMMONS_QUEST_ID) },
      { node: 'commons', conditions: at(CRAFT_QUEST_ID) },
      { node: 'chat' },
    ],
    nodes: {
      bell: say('Ring the Salvage Bell on the deck first. I need to know how many answer.'),
      welcome: say('Thirty answers. I counted twice. We hauled you up at low water, tangled in an eel net. You were calling for your crew. Here, take this for a hot meal.', 'welcome-2'),
      'welcome-2': say('The pumps are sealed until you have a salvage licence. Cross the timber bridge east to Kade at the Salvage Works. Win a fight with each of his three weapons and bring one specimen back alive.'),
      yard: say('Baton and plate, then follow the iron walkway south to the Dry Dock. Beat a drone. Then Brandt has you.'),
      brandt: say('Brandt has you. Do what she says, in the order she says it.'),
      debrief: say('Baton, pistol, focus, and a wisp in a crate. Three ways to hurt a thing and one way not to. Say the circle back to me.', 'debrief-2'),
      'debrief-2': say('Baton beats the shooter. Pistol beats the psion. Focus beats the plate. Study it first if you do not know which it is. Good. Now go south to the Quay and get fed. Okonkwo will show you the rest.'),
      commons: say('Lantern Quay lies south of the lock. Okonkwo and Oduya have you until they say otherwise.'),
      oath: say('Left hand on the rail. Repeat after me. What the sea gives up, I bring ashore. What calls from below, I answer. I leave no name uncounted.', 'oath-2'),
      'oath-2': say('Licence granted. The Pump House lift is yours. Before you go below, ask Lune why your name was already in the ledger.'),
      reissued: say('Cohort 41. Thirty-one of us went into Site Tallow two years ago. Nobody came out. Then the Roster printed our names again. Every time a page came through, the harbour gave up another body. Breathing.', 'reissued-2'),
      'reissued-2': say('You were the last. I was the first. That sound under the deck is the rest of us still calling for help. The Directorate pays us to keep the pumps running. If you want to know what happened at Tallow, walk spinward, round the Massif the way the Span turns. Start at Harrowgate, over the Seam. They need operatives.'),
      chat: { speaker: 'npc', text: 'Listen when the tide turns. If the bell rings by itself, fetch me.', options: [bye] },
    },
  },
  {
    id: 'armourer-kade',
    entries: [{ node: 'kit', conditions: tut('kit') }, { node: 'equip', conditions: tut('equip') }, { node: 'chat' }],
    nodes: {
      kit: say('This baton came up with the nets last winter. That is your name on the grip, isn’t it? One baton, one coil pistol, one focus and a scrap carapace. Baton in your hand and plate on your back first. Brandt will want the other two at the dock.'),
      equip: say('Baton in your hand, plate on your back. Then the dock. You can only hold one weapon at a time, so keep the others in your pack.'),
      chat: { speaker: 'npc', text: 'Scrap issue only until you have earned better. Then you make better yourself, at the Net Loft.', options: [{ text: 'Show me the rack.', effects: [{ type: 'openShop', shopId: 'kestrel-armoury' }], next: null }, bye] },
    },
  },
  {
    id: 'range-master-brandt',
    entries: [
      { node: 'circle', conditions: tut('brandt') },
      { node: 'pistol', conditions: tut('pistol') },
      { node: 'notes', conditions: tut('study') },
      { node: 'focus', conditions: tut('focus') },
      { node: 'wisp', conditions: tut('wisp') },
    ],
    nodes: {
      circle: say('Vale says you can swing a stick. Every recruit can. Now the circle, so listen. The baton beats anything that shoots: close in and it has nowhere to aim. The pistol beats a psion: it cannot think a dart out of the air. The focus beats plate: armour does not stop a thought.', 'circle-2'),
      'circle-2': say('Everything out there leans one way. Study it first and your notes say which. The echo decoys hum, so they are psions. Pistol out. Drop one from range.'),
      pistol: say('Pistol. Echo decoy. From range. If you walk up and hit it with the grip I will know.'),
      notes: {
        speaker: 'npc',
        text: 'Plated drone next. Do not hit it yet. Study it: stand close, look hard, and your notes will tell you what it fears. Show me when you have them.',
        options: [{ text: 'Here are my notes.', conditions: [{ type: 'hasFlag', flag: studiedFlag('plated-drone') }], effects: [{ type: 'emitSignal', signal: PLATED_NOTES }], next: 'notes-read' }, { text: 'Not yet.', next: null }],
      },
      'notes-read': say('Weak to psionics. Plate turns a baton and skips a dart, but a focus goes straight through it, and studied it goes down faster. Focus out. Put one down.'),
      focus: say('Focus. Point it at the plate and think unkind thoughts.'),
      wisp: say('The wisps are Achebe’s, not mine. Wear one down gently and contain it before it fades. A wisp you kill is a wisp you failed to contain. Pick up the dust it leaves; Oduya will want it.'),
    },
  },
  {
    id: 'cook-tavi',
    entries: [{ node: 'bowl', conditions: rounds('mess') }, { node: 'eat', conditions: rounds('eat') }, { node: 'eel', conditions: rounds('eel') }, { node: 'cook', conditions: craft('cook') }, { node: 'chat' }],
    nodes: {
      bowl: say('Vale paid for thirty-one bowls two winters ago. Yours is the last. I kept the chit, if you want to see the date.'),
      eat: say('Eat it. It is getting cold while you look at it.'),
      eel: { speaker: 'npc', text: 'Okonkwo sent you for an eel. Six scrip, raw. Second bowl is never on the house. I sell; I do not buy. Okonkwo buys.', options: [{ text: 'Show me what you have.', effects: [{ type: 'openShop', shopId: 'kestrel-mess' }], next: null }, bye] },
      cook: say('The cooker is behind me. Eel on, lid down, do not wander off. Cooking is chemistry you can eat.'),
      chat: { speaker: 'npc', text: 'Eat. The Span is long and you are thin.', options: [{ text: 'What is on?', effects: [{ type: 'openShop', shopId: 'kestrel-mess' }], next: null }, bye] },
    },
  },
  {
    id: 'quartermaster-okonkwo',
    entries: [{ node: 'rounds', conditions: rounds('okonkwo') }, { node: 'rounds-waiting', conditions: rounds('rounds') }],
    nodes: {
      rounds: say('Recruit. Fed? Good. This is how the Quay works. The locker keeps what you cannot carry, and it is the same locker in every outpost on the Span. The board posts contracts: daily and weekly work for scrip and commendations. The exchange is where operatives trade with each other: post an order here, collect it at any outpost mailbox.', 'rounds-2'),
      'rounds-2': say('The tram is south, in the terminal. Board the car and the map opens; walk into a station once and the line will bring you back to it. Medic Sauer is in the Clinic, and she will want to look at you. Then buy an eel off Tavi. Anything you do not need, sell to me. Half what it is worth, which is more than it is worth to you.'),
      'rounds-waiting': say('Locker, board, exchange, tram, Sauer. Then an eel off Tavi. I count everything twice, recruit, including you.'),
    },
  },
  {
    id: 'medic-sauer',
    entries: [{ node: 'rounds', conditions: rounds('rounds') }],
    nodes: {
      rounds: say('Sit. Breathe. Integrity comes back on its own if you stop getting hit. Food puts it back faster, and a poultice faster still. I sell them, or make your own at the synthesiser.', 'rounds-2'),
      'rounds-2': say('If the Span puts you down anyway, medical will carry you somewhere safe and patch you up. You keep your kit. You lose your dignity. Try not to make a habit of it.'),
    },
  },
  {
    id: 'technician-oduya',
    entries: [
      { node: 'start', conditions: craft('oduya') },
      { node: 'gather', conditions: craft('gather') },
      { node: 'refine', conditions: craft('refine') },
      { node: 'fabricate', conditions: craft('fabricate') },
      { node: 'synthesise', conditions: craft('synthesise') },
      { node: 'cook', conditions: craft('cook') },
      { node: 'early', conditions: at(COMMONS_QUEST_ID) },
    ],
    nodes: {
      start: say('Everything you wear on the Span, somebody made. Today that is you. Raw stock first: Kestrel Lake, east of the lock. Scrap off the heaps is Salvage. Greens off the allotment is Biochemistry. That glow on the ground is a faint trace; sampling it is Research.', 'start-2'),
      'start-2': say('Then back here. Refinery turns scrap into plating. Fabricator turns plating into kit. Synthesiser turns greens and trace into medicine. Tavi’s cooker does the eel. Look for the pale stripes at each work station.'),
      gather: say('Two scrap, two greens, one trace, off the shore of Kestrel Lake. Heaps run dry; they come back. The rats will not bother you if you do not bother them.'),
      refine: say('Refinery. Two scrap in, one plate out. That is Refining, and it never gets more interesting than that.'),
      fabricate: say('Fabricator. One plate makes a pair of gauntlets. Better gear needs better plate, and better plate needs a better operative. Put them on.'),
      synthesise: say('Synthesiser. Two greens and a pinch of trace makes a poultice. Keep it for a bad day.'),
      cook: say('Last one is Tavi’s. The cooker in the Eel House. Eel on, lid down. Then Lune wants you, and Vale after her.'),
      early: say('Okonkwo has you first. Do her rounds, then come back and I will teach you to make things.'),
    },
  },
  {
    id: 'registrar-lune',
    entries: [{ node: 'file', conditions: oath('file') }, { node: 'trail', conditions: trail('lune') }, { node: 'chat' }],
    nodes: {
      file: say('Your salvage record. See the amber stamp? That is the berth where we found you. The ink is two years old. And this field, PREVIOUS INTAKE. It is filled in. Do not ask me about it until Vale has sworn you in.'),
      trail: say('You want to know about PREVIOUS INTAKE. The answer is in the Roster, in the old customs house under the lock. Take the Pump House lift. Officer Hask will show you.'),
      chat: { speaker: 'npc', text: 'Every operative has a file. Every file has an operative. I keep them matched.', options: [bye] },
    },
  },
  {
    id: 'officer-hask',
    entries: [{ node: 'roster', conditions: trail('hask') }, { node: 'chat' }],
    nodes: {
      roster: say('You again. Do not take it personally, everyone says that. The Roster is in the Print Room. Take the east timber bridge north across the flooded hall. Look for the amber stamp. Read the open drawer. It is always open on the file of whoever is reading it.'),
      chat: { speaker: 'npc', text: 'Processing, the Print Room, the Recovery Ward and Roster Holding. You have been through all four before.', options: [bye] },
    },
  },
];
