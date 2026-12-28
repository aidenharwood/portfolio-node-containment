import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition } from '../../../quests/questDefinition.ts';
import { active, say } from '../../catalog/dialogueKit.ts';
import { DOOR } from '../flags.ts';
import { PROOF_OF_EXISTENCE as id } from '../places.ts';
import { beat, fetch, flag, give, note, paid, scrip, step, talkTo, tell, trained, use } from './questKit.ts';

const stamped = (door: string, stamp: string) => [flag(door), note(`Stamped: ${stamp}. The next door unlocks.`)];

export const PROOF_QUEST: QuestDefinition = {
  id,
  name: 'Proof of Existence',
  category: 'tutorial',
  summary: 'MCorp Reception pulled you out of the river. Nobody may let you into the city until a form says you exist, and the form wants seven stamps.',
  steps: [
    step('wake', 'Talk to Pym in the drying room.', [talkTo('reception-pym', 'Talk to Pym')], {
      fieldNote: 'Click Pym to walk over and talk. Drag to turn the view. Right-click anything for more options.',
      onComplete: [flag(DOOR.yard), note('The door on the east side unlocks. Click a door to walk through it.')],
    }),
    step('garden', 'Go through the east door and find Tull in the winter garden.', [talkTo('reception-tull', 'Talk to Tull')], {
      fieldNote: 'Follow the line on the floor. It always leads to the next thing in your journal.',
    }),
    step('forage', 'Check an eel trap by the pool and cut two greens from the trays.', [
      { type: 'gather', itemId: 'basin-eel', count: 1, label: 'Catch an eel' },
      { type: 'gather', itemId: 'allotment-greens', count: 2, label: 'Cut tray greens' },
    ], { fieldNote: 'Click a trap or a tray to work it. Open Skills to see what each job trains. A spot you have emptied fills up again.' }),
    step('cook', 'Smoke the eel at the cooker on the garden’s north wall.', [{ type: 'craft', itemId: 'smoked-eel', count: 1, label: 'Cook a smoked eel' }], {
      fieldNote: 'Click the cooker and choose smoked eel. Stand still until the bar fills.',
    }),
    step('supper', 'Eat the smoked eel.', [{ type: 'useItem', itemId: 'smoked-eel', label: 'Eat the smoked eel' }], {
      fieldNote: 'Open Inventory and click the eel. Food restores integrity, which is what keeps you standing.',
      onComplete: stamped(DOOR.workshop, 'FEEDS SELF'),
    }),
    step('workshop', 'Find Bex in the workshop, through the next door east.', [talkTo('reception-bex', 'Talk to Bex')]),
    step('salvage', 'Strip four pieces of scrap from the wrecked drones.', [{ type: 'gather', itemId: 'scrap-metal', count: 4, label: 'Salvage scrap metal' }], {
      fieldNote: 'The wrecks lie along the south side of the workshop. When one is spent, move to another.',
    }),
    step('refine', 'Press the scrap into two plates at the refinery.', [{ type: 'craft', itemId: 'scrap-plating', count: 2, label: 'Refine scrap plating' }], {
      fieldNote: 'Raw things go into the refinery first. Two scrap make one plate.',
    }),
    step('build', 'Build a shock baton and a pair of gauntlets at the fabricator.', [
      { type: 'craft', itemId: 'scrap-shock-baton', count: 1, label: 'Build a shock baton' },
      { type: 'craft', itemId: 'scrap-gauntlets', count: 1, label: 'Build scrap gauntlets' },
    ], { fieldNote: 'Each takes one plate. Better gear needs a higher Engineering level to build, and a higher combat skill to wear.' }),
    step('wear', 'Put on what you made.', [
      { type: 'equipItem', itemId: 'scrap-shock-baton', label: 'Wield the baton' },
      { type: 'equipItem', itemId: 'scrap-gauntlets', label: 'Wear the gauntlets' },
    ], { fieldNote: 'Click each one in Inventory. Loadout shows what you are wearing and what it does for you.', onComplete: stamped(DOOR.infirmary, 'MAKES THINGS') }),
    step('infirmary', 'See Dr Osei in the infirmary, south of the workshop.', [talkTo('reception-osei', 'Talk to Dr Osei')]),
    step('samples', 'Cut two more greens and collect a pinch of trace dust from the floor.', [
      { type: 'gather', itemId: 'allotment-greens', count: 2, label: 'Cut tray greens' },
      { type: 'gather', itemId: 'trace-dust', count: 1, label: 'Collect trace dust' },
    ], { fieldNote: 'A trace leak is a glowing patch on the floor. Something odd passed that way.' }),
    step('poultice', 'Mix a greens poultice at the synthesiser.', [{ type: 'craft', itemId: 'greens-poultice', count: 1, label: 'Synthesise a greens poultice' }], {
      fieldNote: 'Medicine is quicker than food in a fight, and most of it makes you better at something for a while.',
      onComplete: stamped(DOOR.range, 'MENDS SELF'),
    }),
    step('range', 'Report to Sergeant Kade on the firing line, south of the infirmary.', [talkTo('reception-kade', 'Talk to Sergeant Kade')]),
    step('melee', 'Put on the carapace and knock out the needle turret with your baton.', [
      { type: 'equipItem', itemId: 'scrap-carapace', label: 'Wear the carapace' },
      { type: 'defeat', creatureId: 'training-drone', count: 1, style: 'melee', label: 'Defeat a needle turret in melee' },
    ], {
      fieldNote: 'Click the turret to attack, and you keep going until one of you stops. Walk away to break off. Melee beats ranged.',
      onComplete: [trained('closeQuarters', 140), trained('fortitude', 140)],
    }),
    step('ranged', 'Wield the coil pistol and shoot the static veil.', [
      { type: 'equipItem', itemId: 'scrap-coil-pistol', label: 'Wield the coil pistol' },
      { type: 'defeat', creatureId: 'echo-decoy', count: 1, style: 'ranged', label: 'Shoot a static veil' },
    ], { fieldNote: 'Ranged beats psionics. You need a clear line to the target.', onComplete: [trained('marksmanship', 140), trained('fortitude', 70)] }),
    step('psionic', 'Wield the psi focus and put down the riot frame.', [
      { type: 'equipItem', itemId: 'scrap-psi-focus', label: 'Wield the psi focus' },
      { type: 'defeat', creatureId: 'plated-drone', count: 1, style: 'psionic', label: 'Defeat a riot frame with the focus' },
    ], { fieldNote: 'Psionics beat melee. That closes the circle. Every creature’s colour tells you how it fights.', onComplete: [trained('psionics', 140), trained('fortitude', 70)] }),
    step('contain', 'Take a Pipe Mimic alive, by the cells on the far side of the range.', [{ type: 'contain', creatureId: 'well-echo', count: 1, label: 'Contain a Pipe Mimic' }], {
      fieldNote: 'Attack until you hold fire by yourself, then click it again to contain it. Some quests want a thing alive. If it dies, another turns up.',
      onComplete: [trained('fortitude', 140), ...stamped(DOOR.cashier, 'HOLDS OWN')],
    }),
    step('cashier', 'See Merrin in the cash office, through the door on the north side of the range.', [talkTo('reception-merrin', 'Talk to Merrin')]),
    step('spend', 'Buy a loaf from Merrin and open one of the lockers behind you.', [
      fetch('day-old-loaf', 1, 'Buy a day-old loaf'),
      use('storage-locker', 'Open a locker'),
    ], {
      fieldNote: 'Right-click Merrin to trade. Lockers hold what you are not carrying, and every locker in the city opens onto the same shelves.',
      onComplete: stamped(DOOR.records, 'PAYS WAY'),
    }),
    step('records', 'Take the form to Quince in the records office, next door west.', [talkTo('reception-quince', 'Talk to Quince')], {
      onComplete: stamped(DOOR.boat, 'KEEPS RECORDS'),
    }),
    step('leave', 'Board the boat. It only goes one way.', [use('reception-boat', 'Board the boat to Riverside')], {
      fieldNote: 'You can put the kettle on in here for as long as you like, but nobody comes back once they have left.',
    }),
  ],
  ...paid([scrip(30)], [give('smoked-eel', 2), note('Stamped: LEAVES. You exist. Gold marks show who could use a favour, and several of them are up the steps in Exchange Square.')], ['Two smoked eels', 'The freedom of the city']),
};

export const PROOF_DIALOGUES: readonly DialogueDefinition[] = [
  tell('reception-pym', id, 'wake', [
    'Oh, good. You’re wet, but you’re upright. This is MCorp Reception. We fished you out of the river about an hour ago.',
    'I can’t let you into the city yet. According to the register you don’t exist, and they’re strict about that. Seven stamps on this form, and you do.',
    'Everybody in here teaches you one thing and stamps you for it. The door on the east side knows you’re coming. Mind the washing.',
  ]),
  tell('reception-tull', id, 'garden', [
    'Mind the pool. It’s the only bit of river that’s allowed indoors.',
    'First stamp is for feeding yourself. Get an eel out of a trap, and two greens while you’re at it. Then smoke the eel. People who eat them raw don’t get a second stamp.',
  ]),
  tell('reception-bex', id, 'workshop', [
    'This whole city is made out of the last one. Strip a wreck, press the scrap, build something with it. That’s the job, and it’s everybody’s job.',
    'The refinery’s the hot one and the fabricator’s the one with the teeth. I want to see a baton and a pair of gauntlets. I don’t want to see any fingers.',
  ]),
  tell('reception-osei', id, 'infirmary', [
    'Hold still. Pulse, yes. Opinions, probably. You’ll do.',
    'Food is for afterwards. Medicine is for during. Two greens and a pinch of trace dust make a poultice, and the synthesiser does the difficult part. The dust is safe. The dust is mostly safe.',
  ]),
  tell('reception-kade', id, 'range', [
    'Three ways to win an argument. Close up, far off, and inside the other fellow’s head. Each one beats another and loses to the third.',
    'Close up beats far off. Far off beats the head. The head beats close up. If you remember one thing from this building, make it that.',
    'Here. A pistol, a focus and a chest plate, on the house. Put the plate on, go through the glass and introduce your baton to the turret.',
  ], { effects: [give('scrap-coil-pistol'), give('scrap-psi-focus'), give('scrap-carapace')] }),
  tell('reception-kade', id, 'ranged', ['That’s the turret. It can’t aim at anything closer than its own nose. Now the veil, and stay well back. It gets in through the eyes.']),
  tell('reception-kade', id, 'psionic', ['Good. The riot frame’s all plate on the outside and all nerves on the inside. Don’t hit it. Think at it.']),
  tell('reception-kade', id, 'contain', ['Last one, and this one I want alive. Wear it down gently. When you catch yourself holding back, that’s the moment. The cells are behind it.']),
  tell('reception-merrin', id, 'cashier', [
    'Twenty-five scrip. Don’t spend it all in one place. There is only one place, but don’t.',
    'Buy yourself a loaf from me, so I can see you know how. Then open a locker. Put something in it if you like. It’ll be in every other locker in the city, and nobody has ever explained that to me either.',
  ], { effects: [give('meridian-scrip', 25)] }),
  {
    id: 'reception-merrin',
    entries: [{ node: 'broke', conditions: [active(id, 'spend'), { type: 'lacksItem', itemId: 'day-old-loaf' }] }],
    nodes: {
      broke: {
        speaker: 'npc',
        text: 'One loaf, two scrip. Take your time. I’ll be counting this drawer.',
        options: [
          { text: 'Show me what you have.', effects: [{ type: 'openShop', shopId: 'reception-window' }], next: null },
          { text: 'I’ve spent it all.', effects: [give('day-old-loaf')], next: 'charity' },
          { text: 'Goodbye.', next: null },
        ],
      },
      charity: say('All of it? In here? Well, that’s a lesson too. Have this one. I’ll put it down as spillage.'),
    },
  },
  tell('reception-quince', id, 'records', [
    'Last desk. This is your journal. Whatever anybody asks of you goes in it, along with what they want you to bring. It never forgets, which makes one of us.',
    'A gold mark over somebody’s head means they need a favour. Favours earn quest points, and there are doors out there that open for nothing else.',
    'You’ll want me to say which to do first. I’m not going to. It’s the one freedom we’re licensed to hand out. The boat’s through there.',
  ]),
];
