import type { SkillId } from '../../../character/skills.ts';
import { studiedFlag } from '../../../combat/study.ts';
import type { DialogueDefinition } from '../../../dialogue/dialogue.ts';
import type { QuestDefinition, QuestStepDefinition } from '../../../quests/questDefinition.ts';
import type { GameEffect } from '../../../rules/effects.ts';
import { active, completed, say } from '../../catalog/dialogueKit.ts';
import { CENTRAL, EXCHANGE_SQUARE, UNIT_THIRTEEN } from '../places.ts';

const ARMOUR_NOTES = 'w1:armour-notes';

const during = (stepId: string) => [active(UNIT_THIRTEEN, stepId)];

const talk = (id: string, npcId: string, label: string, journal: string, fieldNote: string, onComplete: readonly GameEffect[] = []): QuestStepDefinition => ({
  id,
  journal,
  fieldNote,
  objectives: [{ type: 'talkTo', npcId, label }],
  ...(onComplete.length > 0 ? { onComplete } : {}),
});

const issue = (itemId: string, count = 1): GameEffect => ({ type: 'giveItem', itemId, ...(count > 1 ? { count } : {}) });
const trained = (skill: SkillId, amount: number): GameEffect => ({ type: 'grantExperience', skill, amount });

export const UNIT_THIRTEEN_QUEST: QuestDefinition = {
  id: UNIT_THIRTEEN,
  name: 'Unit Thirteen',
  category: 'tutorial',
  stepsAddedBeforeStepIds: 5,
  summary: 'You came ashore at Rinse Row with somebody’s address sewn into your coat. Block 12 already has a tenant with your eyes. Follow the water main to MCorp’s underground containment site.',
  steps: [
    talk('wake', 'deckhand-dew', 'Talk to the deckhand', 'Talk to the deckhand beside you on the Rinse Row pier.', 'Click Dew to walk over and talk. Drag to turn. Right-click for options.'),
    talk('coat', 'washer-mina', 'Collect your coat', 'Collect your coat from Mina in the laundry, at the west end of Rinse Row.', 'Go west past the apron rails to the roof with the neon washing machine. Open Map beside the minimap to plan a route.', [issue('day-old-loaf')]),
    {
      id: 'square',
      journal: 'Follow the west road north and cross the bridge to Exchange Square.',
      fieldNote: 'Look for the big lit board over the gate. Everybody walks under it sooner or later. The whole city banks, trades and picks up work in the row of buildings behind it.',
      objectives: [{ type: 'enterArea', districtId: CENTRAL, areaId: EXCHANGE_SQUARE, label: 'Walk to Exchange Square' }],
      onComplete: [{ type: 'notify', text: 'The board clacks as you step into the square. 412,012. 412,013. 412,012. Several people look round.' }],
    },
    talk('count', 'counter-fenn', 'Ask Fenn about the count', 'Ask Fenn about the count, under the Tally.', 'The Tally is the gate with the board on top, across the road from the square. Fenn keeps it.'),
    {
      id: 'bearings',
      journal: 'Open a locker and look over the exchange while Fenn rings Block 12.',
      fieldNote: 'Lockers are in Deposit House, under the neon padlock. The Exchange is next door, under the rising green line, and trades with other players even while you are away. Every locker in the city opens onto the same shelves. Workbenches are north in the Commons.',
      objectives: [
        { type: 'interactWith', objectId: 'w1-locker', label: 'Open a locker' },
        { type: 'interactWith', objectId: 'exchange-desk', label: 'Look over the exchange' },
      ],
      onComplete: [{ type: 'notify', text: 'No scanner has seen you yet. The locker opened to your hand anyway, and the exchange already had you down as Unit 13.' }],
    },
    {
      id: 'landing',
      journal: 'Cross the east bridge to Floodline and scan in at the red eye in Block 12.',
      fieldNote: 'Take the south bridge and keep going. The eye hangs over the street in front of the tall block.',
      objectives: [{ type: 'interactWith', objectId: 'ration-terminal', label: 'Scan your ID' }],
      onComplete: [{ type: 'notify', text: '12 UNITS  //  13 TENANTS. Welcome home, Unit 13. You hear your own voice answer from a storm drain.' }],
    },
    talk('vale', 'dr-nia', 'Tell Dr Nia', 'Tell Dr Nia about Unit 13.', 'She stands just west of the scanner. Open Map beside the minimap to plan a route.', [issue('meridian-scrip', 30)]),
    talk('kit', 'tech-bo', 'Draw kit from Bo', 'Meet Bo in his Rig Lab, under the neon hand just east of the scanner.', 'Follow the route inside. Keep four pack slots free. Bo buys scrap and sells replacements.', [
      issue('scrap-shock-baton'),
      issue('scrap-coil-pistol'),
      issue('scrap-psi-focus'),
      issue('scrap-carapace'),
    ]),
    {
      id: 'equip',
      journal: 'Equip your scrap shock baton and wear your scrap carapace.',
      fieldNote: 'In Inventory, click the baton to Wield and the carapace to Wear. Changing weapons returns the old one to your pack.',
      objectives: [
        { type: 'equipItem', itemId: 'scrap-shock-baton', label: 'Equip the shock baton' },
        { type: 'equipItem', itemId: 'scrap-carapace', label: 'Wear the carapace' },
      ],
    },
    {
      id: 'gather',
      journal: 'Work a wreck and a trace on Scrap Row, east of the Rig Lab. Pick greens from the trays in the yard behind it.',
      fieldNote: 'Gather twice for metal and greens. Salvage, Research and Biochemistry improve as you work. Depleted resources refill.',
      objectives: [
        { type: 'gather', itemId: 'scrap-metal', count: 2, label: 'Salvage scrap metal' },
        { type: 'gather', itemId: 'allotment-greens', count: 2, label: 'Pick hydroponic greens' },
        { type: 'gather', itemId: 'trace-dust', count: 1, label: 'Sample a trace leak' },
      ],
    },
    {
      id: 'refine',
      journal: 'Refine two scrap metal into a plate at the refinery in the Rig Lab.',
      fieldNote: 'Choose scrap plating. Stay until the bar fills. Check an item’s Sources to find materials.',
      objectives: [{ type: 'craft', itemId: 'scrap-plating', count: 1, label: 'Refine scrap plating' }],
    },
    {
      id: 'fabricate',
      journal: 'Make scrap gauntlets at Bo’s fabricator. Put them on.',
      fieldNote: 'Assemble one pair of scrap gauntlets. Equip them from Inventory. Engineering unlocks stronger gear.',
      objectives: [
        { type: 'craft', itemId: 'scrap-gauntlets', count: 1, label: 'Assemble scrap gauntlets' },
        { type: 'equipItem', itemId: 'scrap-gauntlets', label: 'Wear the gauntlets' },
      ],
    },
    {
      id: 'synthesise',
      journal: 'Mix a greens poultice at the synthesiser in the Rig Lab.',
      fieldNote: 'Combine two greens and one trace dust. Keep the poultice for a quick heal during combat.',
      objectives: [{ type: 'craft', itemId: 'greens-poultice', count: 1, label: 'Synthesise a greens poultice' }],
    },
    {
      id: 'provisions',
      journal: 'Speak to Uma southwest of the scanner and buy a raw canal eel at Eel Express.',
      fieldNote: 'Speak to Uma. Buy a raw eel for six scrip from her or the Eel Express counter. Bo and the Bolt Exchange buy scrap.',
      objectives: [
        { type: 'talkTo', npcId: 'logistics-uma', label: 'Speak to Uma' },
        { type: 'obtainItem', itemId: 'basin-eel', count: 1, label: 'Buy a canal eel' },
      ],
    },
    {
      id: 'cook',
      journal: 'Prepare a field ration at the cooker next to Uma.',
      fieldNote: 'Choose smoked eel at the cooker. Uma sells another raw eel if you need one.',
      objectives: [{ type: 'craft', itemId: 'smoked-eel', count: 1, label: 'Cook a smoked eel' }],
    },
    {
      id: 'supper',
      journal: 'Eat your smoked eel before the trip to W1.',
      fieldNote: 'Choose Eat on the smoked eel in Inventory. Food restores integrity. You also heal between fights.',
      objectives: [{ type: 'useItem', itemId: 'smoked-eel', label: 'Eat the smoked eel' }],
    },
    {
      id: 'watch',
      journal: 'Read the contract terminal in Dispatch, the brick house west of Uma with the paper plane on it. Leave anything heavy in the locker across from it.',
      fieldNote: 'Contracts pay for daily and weekly jobs. Type /help for chat commands. Right-click another player to invite them to a party.',
      objectives: [
        { type: 'interactWith', objectId: 'w1-orders', label: 'Read the contracts' },
      ],
    },
    {
      id: 'descend',
      journal: 'Cross the canal. Go into the W1 Headhouse at the north end of the east bank and take the inspection lift down.',
      fieldNote: 'Both bridges lead there. The lift stands past the turnstiles. The one in the intake always takes you back outside.',
      objectives: [{ type: 'interactWith', objectId: 'w1-airlock', label: 'Descend into Stillwater Works' }],
    },
    {
      id: 'drone',
      journal: 'Take the west walkway. Disable a needle turret with the baton.',
      fieldNote: 'Click to attack. Melee beats ranged. Walk away to stop. You recover at Block 12 if you fall.',
      objectives: [{ type: 'defeat', creatureId: 'training-drone', count: 1, style: 'melee', label: 'Defeat a needle turret in melee' }],
      onComplete: [trained('closeQuarters', 30), trained('fortitude', 20)],
    },
    talk('brandt', 'agent-sol', 'Report to Agent Sol', 'Report to Sol beside the intake lift.', 'Fights train your weapon skill and Fortitude. Open Skills and select a skill to see its unlocks.'),
    {
      id: 'pistol',
      journal: 'Wield the coil pistol and shoot a static veil in the east gallery.',
      fieldNote: 'Ranged beats psionics. Keep the target in sight.',
      objectives: [
        { type: 'equipItem', itemId: 'scrap-coil-pistol', label: 'Equip the coil pistol' },
        { type: 'defeat', creatureId: 'echo-decoy', count: 1, style: 'ranged', label: 'Shoot a static veil' },
      ],
      onComplete: [trained('marksmanship', 30), trained('fortitude', 10)],
    },
    {
      id: 'study',
      journal: 'Study a riot frame on the north walkway. Bring your notes to Sol.',
      fieldNote: 'Right-click a riot frame and choose Study. Check its weakness in the Bestiary.',
      objectives: [{ type: 'signal', signal: ARMOUR_NOTES, npcId: 'agent-sol', label: 'Study a riot frame and show Sol' }],
    },
    {
      id: 'focus',
      journal: 'Wield the psi focus and disable a riot frame in the north.',
      fieldNote: 'Psionics beat melee. Check Loadout for your gear and Dossier for its effect on your stats.',
      objectives: [
        { type: 'equipItem', itemId: 'scrap-psi-focus', label: 'Equip the psi focus' },
        { type: 'defeat', creatureId: 'plated-drone', count: 1, style: 'psionic', label: 'Defeat a riot frame with the focus' },
      ],
      onComplete: [trained('psionics', 30), trained('fortitude', 10)],
    },
    {
      id: 'isolate',
      journal: 'Shut the valves in the west and east galleries in either order.',
      fieldNote: 'Look for the red handwheels. The centre walkway goes straight to the wet well.',
      objectives: [
        { type: 'interactWith', objectId: 'w1-west', label: 'Isolate the west feed' },
        { type: 'interactWith', objectId: 'w1-east', label: 'Isolate the east feed' },
      ],
    },
    {
      id: 'wisp',
      journal: 'Contain a living Pipe Mimic in the north wet well. Pick up two trace dust.',
      fieldNote: 'Weaken the eye, then choose Contain before it dies. Take the dust it leaves. If it dies, wait for another mimic.',
      objectives: [
        { type: 'contain', creatureId: 'well-echo', count: 1, label: 'Contain a Pipe Mimic' },
        { type: 'obtainItem', itemId: 'trace-dust', count: 2, from: ['well-echo'], label: 'Collect trace dust from the mimic' },
      ],
      onComplete: [trained('containment', 50)],
    },
    {
      id: 'seal',
      journal: 'Re-contain W1 at the red vessel behind the mimics.',
      fieldNote: 'Each operative must seal the vessel themselves. Other players can still catch a mimic.',
      objectives: [{ type: 'interactWith', objectId: 'w1-seal', label: 'Seal the pressure vessel' }],
    },
    {
      id: 'return',
      journal: 'Ride the south lift up and scan in at Block 12 again.',
      fieldNote: 'The intake lift is south across the central walkway. Cross either bridge back to Floodline.',
      objectives: [{ type: 'interactWith', objectId: 'ration-terminal', label: 'Rescan your ID' }],
      onComplete: [{ type: 'notify', text: '12 UNITS  //  12 TENANTS. The drain is silent. Your reflection in the screen mouths “thank you”.' }],
    },
    talk('debrief', 'dr-nia', 'Show Nia the ID', 'Show Dr Nia the tenant ID you found in W1.', 'Open Journal to switch tracked quests. Nia can unlock the inspection line between Block 12 and W1.'),
  ],
  rewards: [issue('meridian-scrip', 40), trained('fortitude', 30)],
  rewardSummary: ['40 Scrip', '30 Fortitude XP', 'W1 inspection line', 'Smoked eel at Eel Express and grip tincture at dose dispensers'],
};

export const UNIT_THIRTEEN_DIALOGUES: readonly DialogueDefinition[] = [
  {
    id: 'deckhand-dew',
    entries: [{ node: 'ashore', conditions: during('wake') }],
    nodes: {
      ashore: say('The deckhand lowers a dripping boat hook. He writes on his palm and holds it up. “ONE PASSENGER TOO MANY.”', 'palm'),
      palm: say('He looks you over, wipes it off and tries again. “NO VOICE. MY SISTER HAS YOUR COAT.” He points west along the row, to a laundry with its lights on.'),
    },
  },
  {
    id: 'washer-mina',
    entries: [
      { node: 'coat', conditions: during('coat') },
      { node: 'road', conditions: during('square') },
    ],
    nodes: {
      coat: {
        speaker: 'npc',
        text: 'My brother hooked you out of the overflow. You were asleep. You were also talking, but your mouth was a word behind.',
        options: [
          { text: 'What did I say?', next: 'said' },
          { text: 'Is that my coat?', next: 'collar' },
        ],
      },
      said: say('“Put the water back.” Over and over, very politely. Here, it’s dry now.', 'collar'),
      collar: say('There’s a name tag in the collar. BLOCK 12, UNIT 13. That’s my stitching, and I’ve never seen you before. There are only twelve flats in Block 12.', 'road'),
      road: say('Nobody can sell you a glass of water until a scanner says you exist. Go up to Exchange Square and ask Fenn. He counts people. Take the west road north, then the bridge on your left. And eat something.'),
    },
  },
  {
    id: 'counter-fenn',
    entries: [
      { node: 'count', conditions: during('count') },
      { node: 'ringing', conditions: during('bearings') },
      { node: 'rang', conditions: during('landing') },
      { node: 'settled', conditions: [completed(UNIT_THIRTEEN)] },
    ],
    nodes: {
      count: say('Four hundred and twelve thousand and twelve. That’s everybody MCorp admits to. Then you stepped onto my square and it went up by one.', 'before'),
      before: {
        speaker: 'npc',
        text: 'It goes up all the time. People have babies. But a baby doesn’t come with an address, and this one did.',
        options: [
          { text: 'Block 12, Unit 13?', next: 'address' },
          { text: 'Which number is right?', next: 'which' },
        ],
      },
      which: say('Both. That’s the trouble. Whoever you are, you were already home. Block 12, Unit 13.', 'address'),
      address: say('I’ll ring the block and tell them to expect you. Have a look round while I do. Lockers, exchange, contracts and benches, all inside a minute’s walk. Everybody ends up here sooner or later.'),
      ringing: say('Still ringing. Somebody has picked up, but they’re only breathing. Try a locker and the exchange desks while I wait.'),
      rang: say('A woman called Nia answered. She says to come over and look into the red eye. Then she asked me why you were calling from upstairs.'),
      settled: say('Back to twelve. It jumps to thirteen when you cross the bridge, just for a second. I’ve stopped writing it down.'),
    },
  },
  {
    id: 'dr-nia',
    entries: [
      { node: 'ring', conditions: during('landing') },
      { node: 'bill', conditions: during('vale') },
      { node: 'last', conditions: during('debrief') },
    ],
    nodes: {
      ring: say('Scan in at the red eye. If it asks for your flat number, step away.'),
      bill: say('Thirteen? They welded the lift shut above twelve. Somebody’s still drawing water up there.', 'count'),
      count: {
        speaker: 'npc',
        text: 'We drained the pipe yesterday. It asked us to put the water back. In your voice.',
        options: [
          { text: 'Who else heard it?', next: 'payer' },
          { text: 'How do we stop it?', next: 'plan' },
        ],
      },
      payer: say('Six people. MCorp sent five memory wipes. I told them I’d take mine after lunch.', 'plan'),
      plan: say('It lives in the grid under W1. I need a live sample before MCorp purges the block. Draw kit from Bo at the Rig Lab, make gloves and pack a meal. Thirty scrip should cover it.'),
      last: say('That’s your retina on the ID. Look at the issue date. You signed this lease a year before you woke up.', 'roof'),
      roof: say('Unit 13 is real. Top of Block 12, above the weld. Its light came on the night you arrived, and nobody has ever seen you leave.', 'key'),
      key: say('I’ve unlocked the inspection line beside the scanner. It runs straight to W1. Keep that ID. This city thinks you already live here.'),
    },
  },
  {
    id: 'tech-bo',
    entries: [{ node: 'loan', conditions: during('kit') }],
    nodes: {
      loan: say('The baton’s a loan. The pistol’s a loan. If that little glass thing starts talking to you, it’s yours.', 'gear'),
      gear: say('Wear the plates and hold the baton. You’ll need gloves for the valves. My press takes one plate. Try the wrecks in Scrap Row.'),
    },
  },
  {
    id: 'agent-sol',
    entries: [
      { node: 'tactics', conditions: during('brandt') },
      { node: 'notes', conditions: during('study') },
      { node: 'catch', conditions: during('wisp') },
    ],
    nodes: {
      tactics: say('You closed on the turret. Good. The static veils in the east gallery attack your mind. Shoot one from range. Then study a riot frame and report back.'),
      notes: {
        speaker: 'npc',
        text: 'Tell me what’s moving inside that armour.',
        options: [
          { text: 'Here are my notes.', conditions: [{ type: 'hasFlag', flag: studiedFlag('plated-drone') }], effects: [{ type: 'emitSignal', signal: ARMOUR_NOTES }], next: 'read' },
          { text: 'I need another look.', next: null },
        ],
      },
      read: say('Neural tissue. A focus can hit that through the plating. Then isolate the two feeds. I need the mimic alive.'),
      catch: say('The eye opens when the shell weakens. Stop firing and contain it. Collect the trace dust before you leave.'),
    },
  },
];
