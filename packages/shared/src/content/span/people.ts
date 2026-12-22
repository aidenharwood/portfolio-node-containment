import type { CharacterAppearance, Uniform } from '../../character/appearance.ts';
import type { DialogueDefinition } from '../../dialogue/dialogue.ts';
import type { ShopDefinition } from '../../economy/shop.ts';
import type { NpcId } from '../../ids.ts';
import type { NpcDefinition } from '../../world/entities.ts';
import type { RegionDefinition } from '../../world/region.ts';
import { NIGHT_PATCH } from './quests/rinseRow.ts';
import { LONG_BLINK, SPILL_WIDTH, FLOODLINE_ROUTES, LOST_IN_THE_WASH, UNIT_THIRTEEN } from './meridian.ts';
import { HOTPOT } from './hotpot.ts';
import { CONTRACTS_OFFICE } from '../catalog/services.ts';

type Look = [physique: CharacterAppearance['physique'], skin: string, hair: CharacterAppearance['hairStyle'], hairColor: string, extra?: Partial<CharacterAppearance>];

const look = ([physique, skinTone, hairStyle, hairColor, extra = {}]: Look): CharacterAppearance => ({
  physique,
  bodyType: 'average',
  height: 1,
  skinTone,
  hairStyle,
  hairColor,
  eyeColor: '#3a2a1a',
  faceMark: 'none',
  augment: 'none',
  ...extra,
});

interface Resident {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly examine: string;
  readonly uniform: Uniform;
  readonly look: Look;
  readonly says: string;
  readonly shop?: string;
  readonly route?: NpcDefinition['route'];
  readonly dialogueId?: string;
}

const RESIDENTS: readonly Resident[] = [
  { id: 'line-rae', name: 'Rae', title: 'Night Express', examine: 'An MCorp badge on a faded transit uniform.', uniform: 'street', look: ['female', '#935f4a', 'crop', '#e44075'], says: 'The Night Express goes to Lantern Quay. If you get off and see this platform again, keep your eyes shut until the doors close.' },
  { id: 'courier-max', name: 'Max', title: 'Dispatch rider', examine: 'Their insulated satchel is dripping.', uniform: 'courier', look: ['male', '#be8256', 'mohawk', '#38c4dc'], says: 'Someone keeps ordering a single cup of water from a dead phone. Try picking it up, just up the street.' },
  { id: 'watch-jin', name: 'Jin', title: 'MCorp perimeter', examine: 'A second pulse is visible under the neck seal.', uniform: 'siteTactical', look: ['female', '#e8c4a5', 'bun', '#191824'], says: 'If asked, you were here for a routine filter change. If you hear yourself on the PA, get back in the lift.' },
  { id: 'dr-nia', name: 'Dr Nia', title: 'Exposure specialist', examine: 'Her badge photo is looking over her shoulder.', uniform: 'siteLead', look: ['female', '#92533b', 'braids', '#fff0d7', { augment: 'ocularImplant' }], says: 'I test the water every morning. Sometimes it tests me back.' },
  { id: 'tech-bo', name: 'Bo', title: 'Implant mechanic', examine: 'His prosthetic fingers double as a torque wrench.', uniform: 'siteEngineer', look: ['male', '#c88a60', 'bun', '#432526', { bodyType: 'broad' }], says: 'I keep spares. I also buy scrap.', shop: 'kestrel-armoury' },
  { id: 'agent-sol', name: 'Agent Sol', title: 'Containment response', examine: 'Her helmet camera is covered in black tape.', uniform: 'siteTactical', look: ['female', '#693720', 'mohawk', '#fa365b', { faceMark: 'scarCheek' }], says: 'If a drain asks for your ID, keep walking. We’ve lost two technicians to the same sink.' },
  { id: 'logistics-uma', name: 'Uma', title: 'Eel Express', examine: 'A neat stack of ration chits, all bearing the same number.', uniform: 'siteSupply', look: ['female', '#c1865c', 'crop', '#553b90'], says: 'Raw protein, six scrip. Use the field cooker beside me.', shop: 'kestrel-mess' },
  { id: 'sergeant-vale', name: 'Sergeant Imre Vale', title: 'Lock pilot', examine: 'Knotted cord around one wrist. Thirty knots, with just enough room for one more.', uniform: 'field', look: ['male', '#b88a68', 'buzz', '#5a5a5a', { bodyType: 'broad', faceMark: 'scarBrow' }], says: 'The pumps stop at low tide. That is when you can hear them.' },
  { id: 'sergeant-vale-null', name: 'Sergeant Imre Vale', title: 'Intake drill sergeant, again', examine: 'Sergeant Vale. The same scar, the same voice, a uniform two years newer than the one you saw in Kestrel.', uniform: 'command', look: ['male', '#b88a68', 'buzz', '#5a5a5a', { bodyType: 'broad', faceMark: 'scarBrow' }], says: 'Don’t look at me like that, recruit. You were printed too.' },
  { id: 'registrar-lune', name: 'Registrar Lune', title: 'Tide archivist', examine: 'Ink on every finger. Lune has never been seen outside the Archive, and never been seen arriving.', uniform: 'records', look: ['female', '#e0c8b0', 'bun', '#d8d8d8', { bodyType: 'slight', augment: 'ocularImplant' }], says: 'Every operative has a file. Every file has an operative. I keep them matched.' },
  { id: 'registrar-lune-null', name: 'Registrar Lune', title: 'Keeper of the Null files', examine: 'Registrar Lune, here, on the Spindle, with the same ink on the same fingers.', uniform: 'records', look: ['female', '#e0c8b0', 'bun', '#d8d8d8', { bodyType: 'slight', augment: 'ocularImplant' }], says: 'Your file came here before you did. They always do.' },
  { id: 'warden-achebe', name: 'Duty Warden Achebe', title: 'Quarantine Pier', examine: 'Keeps the keys to every cell in Block K on a ring that never jingles.', uniform: 'security', look: ['male', '#5a3a28', 'crop', '#1a1a1a', { augment: 'neuralPort' }], says: 'Block K holds the gentle ones. Wisps, mites, a coat that sulks. The ones that are not gentle are below.' },
  { id: 'lift-warden-ama', name: 'Lift Warden Ama', title: 'Pump House', examine: 'Runs the lift and signs the book. Nobody goes down without her pen.', uniform: 'security', look: ['female', '#6a4a35', 'braids', '#1a1410'], says: 'The lift goes down to Intake. Recruits go down once, at the end of training. Some of them come back up.' },
  { id: 'armourer-kade', name: 'Armourer Kade', title: 'Salvage Works', examine: 'Oil to the elbows. Knows every weapon on the rack by its serial number.', uniform: 'workshop', look: ['male', '#c89a78', 'undercut', '#3a2a1a', { faceMark: 'burnMark' }], says: 'Scrap issue only until you’ve earned better. Then you make better yourself.', shop: 'kestrel-armoury' },
  { id: 'quartermaster-okonkwo', name: 'Quartermaster Okonkwo', title: 'Fish Exchange', examine: 'Counts everything twice, including the people who come back.', uniform: 'courier', look: ['female', '#5a3422', 'crop', '#d8d2c4', { augment: 'ocularImplant' }], says: 'Locker, board, exchange, rations. If you need it in Kestrel, it comes across this counter. The Span Transit terminal is on the south side of the Quay: walk into a station once and the Ring Line will bring you back to it.', shop: 'kestrel-stores' },
  { id: 'cook-tavi', name: 'Tavi Rahman', title: 'Eel House', examine: 'Steam-burned forearms and a ladle that never stops.', uniform: 'market', look: ['male', '#a8775a', 'buzz', '#1a1a1a'], says: 'Eat. The Span is long and you are thin.', shop: 'kestrel-mess' },
  { id: 'technician-oduya', name: 'Technician Oduya', title: 'Net Loft', examine: 'Grease to the wrists and a pencil behind each ear.', uniform: 'workshop', look: ['female', '#6a4834', 'swept', '#1a1a1a', { augment: 'circuitTrace' }], says: 'Refinery, fabricator, synthesiser. Everything you wear on the Span, somebody made on one of these.', shop: 'kestrel-parts' },
  { id: 'medic-sauer', name: 'Medic Hanne Sauer', title: 'Lifeboat Clinic', examine: 'Calm hands, tired eyes, a stethoscope older than the clinic.', uniform: 'clinic', look: ['female', '#e8c8a8', 'long', '#8a6a3a'], says: 'Sit. Breathe. You came out of Intake with a heartbeat I have heard before.', shop: 'kestrel-clinic' },
  { id: 'recruit-dace', name: 'Recruit Dace', title: 'Intake Cohort 41', examine: 'Your bunkmate. Talks in their sleep, always the same sentence.', uniform: 'recruit', look: ['female', '#c69a70', 'mohawk', '#4fa86a', { bodyType: 'slight' }], says: 'They gave us the old barracks. Forty-one. There’s names scratched in the bunks already, and one of them is mine.' },
  { id: 'chaplain-marr', name: 'Chaplain Ivo Marr', title: 'Cohort Hall', examine: 'Says the names of the dead every morning. The list gets longer, and some of the names repeat.', uniform: 'choir', look: ['male', '#d8b090', 'swept', '#e8e2d4'], says: 'We ring the bell when a cohort passes out. We have not rung it for Forty-one. Not yet.' },
  { id: 'widow-hale', name: 'Mrs Hale', title: 'Number Four', examine: 'Lays the table for two every evening.', uniform: 'civic', look: ['female', '#e0bfa0', 'bun', '#8a8a8a', { bodyType: 'slight' }], says: 'My son went to Tallow with Forty-one. He came back last spring. He does not remember the garden.' },
  { id: 'storekeeper-pim', name: 'Pim', title: 'Lines Store', examine: 'Sells bread, string and opinions.', uniform: 'field', look: ['male', '#c8a080', 'crop', '#3a3a3a'], says: 'Bread’s from the Eel House, fish from the lake, and the gossip’s free.', shop: 'lines-store' },
  { id: 'old-man-tobin', name: 'Old Tobin', title: 'Number Twelve', examine: 'Was here when the Meridian came down, he says. He would be two hundred and six.', uniform: 'civic', look: ['male', '#c89a78', 'shaved', '#d0d0d0', { faceMark: 'scarCheek' }], says: 'I saw the ship come down. I saw the first Kestrel built. I saw the first Lune, and the second.' },
  { id: 'officer-hask', name: 'Processing Officer Hask', title: 'The Undertow, B1', examine: 'His sleeves are dripping. The water never reaches the floor.', uniform: 'records', look: ['male', '#c8a080', 'swept', '#4a3a2a', { augment: 'neuralPort' }], says: 'Processing, the Print Room, the Recovery Ward and Roster Holding. You have been through all four before. You will not remember.' },
  { id: 'steward-tull', name: 'Steward Bram Tull', title: 'Co-op Stores, Harrowgate', examine: 'A farmer who keeps the co-op books with the same patience he keeps his rows.', uniform: 'field', look: ['male', '#a86f4c', 'crop', '#3b2618', { bodyType: 'broad' }], says: 'Harrowgate feeds Kestrel and Halcyon both. Lately the Orchard has been feeding on Harrowgate.', shop: 'harrow-stores' },
  { id: 'apothecary-wynn', name: 'Ada Wynn', title: 'Dispenser', examine: 'Her shelves are labelled in three alphabets.', uniform: 'clinic', look: ['female', '#e8c8a8', 'long', '#2a3a2a', { bodyType: 'slight' }], says: 'Since the Orchard started to strain, some of my herbs grow better. I try not to think about why.', shop: 'harrow-apothecary' },
  { id: 'smith-keane', name: 'Joss Keane', title: 'Co-op Fab Shop', examine: 'Rolls ferro plate on a hand press, for the love of it.', uniform: 'workshop', look: ['male', '#a87858', 'undercut', '#5a3a20', { faceMark: 'burnMark' }], says: 'Ferro plate from Spill silt. Better than scrap, and it does not argue back.', shop: 'harrow-smithy' },
  { id: 'publican-dorrit', name: 'Dorrit Venn', title: 'The Plough', examine: 'Pulls a pint like a sermon.', uniform: 'market', look: ['female', '#d8a888', 'swept', '#8a3a20', { bodyType: 'broad' }], says: 'Sit. Eat. Listen. Half of what you need to know on the Terraces gets said in here after dark.', shop: 'the-plough' },
  { id: 'reeve-halvard', name: 'Reeve Halvard', title: 'Co-op Hall', examine: 'Elected reeve of Harrowgate four times. Lost every election, won every vote.', uniform: 'civic', look: ['male', '#c89a78', 'swept', '#8a8a8a'], says: 'The Orchard is a Directorate problem until it is in my wheat. It is in my wheat.' },
  { id: 'baker-ostrowski', name: 'Pia Ostrowski', title: 'Baker', examine: 'Flour to the elbows. The ovens never quite go cold.', uniform: 'market', look: ['female', '#e8c8a8', 'bun', '#c8a060'], says: 'Yesterday’s bread at today’s prices, and the flour is from Harrow wheat. Mostly.', shop: 'ostrowski-bakery' },
  { id: 'farmer-greaves', name: 'Farmer Greaves', title: 'Furrow Hab', examine: 'Mud to the knees and a trowel in each pocket.', uniform: 'field', look: ['male', '#c8a080', 'long', '#d0d0d0', { faceMark: 'freckles' }], says: 'My top field’s walking. Not the crops. The field.' },
  { id: 'farmer-adaeze', name: 'Adaeze Okoro', title: 'Sluice Hab', examine: 'Keeps the sluices on the terraces running, by hand when she must.', uniform: 'field', look: ['female', '#5a3a28', 'braids', '#2a1a10'], says: 'Water runs uphill here if you ask the Span nicely. The Orchard has stopped asking.' },
  { id: 'doctor-amsel', name: 'Dr Amsel', title: 'Lanes Surgery', examine: 'Treats sprains, seed-bites and stubbornness.', uniform: 'clinic', look: ['male', '#d8b090', 'crop', '#4a3a2a'], says: 'Seed-bite. Wash it, burn the dressing, and don’t plant anything for a week.' },
  { id: 'corporal-fenn', name: 'Corporal Fenn', title: 'Orchard Gatehouse', examine: 'The last guard at Site Orchard who still trusts the fence.', uniform: 'security', look: ['male', '#d8b090', 'undercut', '#1a1a1a'], says: 'Strained, they call it. The seed stock is in the rows and the rows are in the seed vault. You figure out which is containing which.' },
  { id: 'dr-kessel', name: 'Dr Ama Kessel', title: 'Director, Site Orchard', examine: 'Has not slept since the Keeper started tending the rows.', uniform: 'clinic', look: ['female', '#6b3f28', 'crop', '#2a1a10', { augment: 'ocularImplant' }], says: 'Site Orchard holds a gardener. The gardener has decided we are weeds. I need operatives, not opinions.' },
  { id: 'fixer-juno', name: 'Juno Reyes', title: 'Fixer, Neon Row', examine: 'Knows a door into every building in Halcyon and a price for each.', uniform: 'street', look: ['female', '#8a6048', 'undercut', '#4fe3ff', { augment: 'circuitTrace' }], says: 'Directorate. Cute. In Halcyon the Combine owns the lights, and the lights own everyone else.', shop: 'halcyon-stores' },
  { id: 'bartender-kit', name: 'Kit Moreau', title: 'The Static Bloom', examine: 'Pours drinks with one hand and works a deck with the other.', uniform: 'arcade', look: ['male', '#c69a70', 'mohawk', '#ff4fa8', { augment: 'jawPlate' }], says: 'The neon moths come in when the door’s open. They like the jukebox. Don’t hit them near the jukebox.', shop: 'static-bloom' },
  { id: 'ripperdoc-sato', name: 'Dr Sato', title: 'Sato Clinic', examine: 'Fits implants, sets bones, asks no questions.', uniform: 'clinic', look: ['female', '#d8b090', 'bun', '#1a1a1a', { augment: 'ocularImplant' }], says: 'Half my patients came back from the undercity with Mr Brightly’s smile. It does not wash off.', shop: 'halcyon-clinic' },
  { id: 'tinker-ash', name: 'Ash', title: 'Neon Works', examine: 'Rebuilds anything with a plug.', uniform: 'workshop', look: ['male', '#6a4834', 'shaved', '#2a2a2a', { augment: 'circuitTrace' }], says: 'Bring plasteel, leave armour. Simple as that.' },
  { id: 'vendor-lin', name: 'Lin', title: 'Night Market', examine: 'Sells what fell off the back of a Combine truck. Several Combine trucks.', uniform: 'arcade', look: ['female', '#e0bfa0', 'long', '#5a2a1a'], says: 'Plasteel plate, synth-weave, a carbine that only fired once. Make an offer.', shop: 'night-market' },
  { id: 'liaison-vance', name: 'Liaison Arden Vance', title: 'Aurelian Combine', examine: 'A good suit and a smile like a press release.', uniform: 'civic', look: ['male', '#e0c8b0', 'swept', '#c8a060', { augment: 'neuralPort' }], says: 'The Combine welcomes the Directorate’s interest in Gallowglass. The Combine would welcome it more if it were quiet.' },
  { id: 'arcade-keeper-mo', name: 'Mo', title: 'Plaza Arcade', examine: 'Runs the arcade and every game in it, rigged or not.', uniform: 'arcade', look: ['male', '#a8775a', 'mohawk', '#b6ff4f'], says: 'One credit a go. The high score table has a name on it that nobody entered.', shop: 'plaza-arcade' },
  { id: 'tenant-roux', name: 'Ines Roux', title: 'Flat 9C', examine: 'Has taped over every screen in her flat.', uniform: 'arcade', look: ['female', '#d8a888', 'crop', '#3a2a1a'], says: 'He talks to me through the fridge now. Mr Brightly. He wants to know if I am satisfied.' },
  { id: 'noodle-cook-han', name: 'Han', title: 'Ninth Street Noodles', examine: 'Twenty years at the same wok on the same corner.', uniform: 'market', look: ['male', '#c69a70', 'buzz', '#1a1a1a'], says: 'Noodles, broth, and the best view of the billboard in Halcyon. Shame about the billboard.', shop: 'ninth-noodles' },
  { id: 'pawnbroker-pike', name: 'Jonah Pike', title: 'Pawn & Patch', examine: 'Weighs every object twice and every customer three times.', uniform: 'street', look: ['male', '#c8a080', 'crop', '#3a3a3a', { augment: 'ocularImplant' }], says: 'Bring me anything from the undercity and we will talk real money. Bring me anything that smiles and I will call the Directorate.', shop: 'pawn-and-patch' },
  { id: 'tenant-okeke', name: 'Tunde Okeke', title: 'Flat 12A', examine: 'Night-shift Combine clerk. Day-shift insomniac.', uniform: 'civic', look: ['male', '#5a3a28', 'crop', '#1a1a1a'], says: 'The bottom ten floors of the Spire stopped answering a month ago. The lifts still go down. Nothing comes up.' },
  { id: 'bartender-reza', name: 'Reza', title: 'The Glasshouse', examine: 'Serves anyone who does not work for the Combine.', uniform: 'street', look: ['female', '#a86f4c', 'braids', '#1a1410'], says: 'Glasshouse rules: no Combine, no screens, no smiling at strangers.', shop: 'glasshouse-bar' },
  { id: 'doc-esperanza', name: 'Doc Esperanza', title: 'Back-alley Clinic', examine: 'No licence, no fees, no waiting list.', uniform: 'clinic', look: ['female', '#c89a78', 'swept', '#5a4a3a'], says: 'Glass hound bites go septic in an hour. Come straight here, not to Sato.' },
  { id: 'runner-tam', name: 'Tam', title: 'Flat 3', examine: 'Runs packages under the Combine’s nose for a living.', uniform: 'courier', look: ['male', '#d8b090', 'undercut', '#1a1a1a'], says: 'I know every way into the undercity. I just don’t use any of them anymore.' },
  { id: 'agent-mercer', name: 'Field Agent Mercer', title: 'Site Gallowglass', examine: 'Has been holding the headhouse alone for nine days on coffee and spite.', uniform: 'security', look: ['female', '#8a6048', 'braids', '#1a1410', { augment: 'ocularImplant' }], says: 'Gallowglass is breached. The Combine says it isn’t. One of us is lying, and I am standing in the breach.' },
  { id: 'scav-boss-mags', name: 'Mags Doherty', title: 'Boss of Rustwater', examine: 'Red hands, a steam-curled fringe and a voice that carries over a cutting torch.', uniform: 'salvage', look: ['female', '#e8c0a0', 'bun', '#a84a2a', { bodyType: 'broad' }], says: 'Rustwater cuts the Meridian for parts. She was our grandmothers’ ship. She can spare a few plates.', shop: 'rustwater-stores' },
  { id: 'scrapper-hallam', name: 'Dutch Hallam', title: 'Hallam’s Breakers', examine: 'Weighs scrap with his eyes and gets it right.', uniform: 'salvage', look: ['male', '#b88a68', 'shaved', '#2a2a2a', { bodyType: 'broad', augment: 'respirator' }], says: 'By weight, not by sentiment. Mind the heaps. Some of them rearrange themselves at night.', shop: 'hallam-breakers' },
  { id: 'cook-bello', name: 'Bello', title: 'Rust Kitchen', examine: 'Cooks anything that can be caught in the bilge.', uniform: 'market', look: ['male', '#5a3a28', 'buzz', '#1a1a1a'], says: 'Bilge broth. Don’t ask. Do eat.', shop: 'rust-kitchen' },
  { id: 'rigger-faye', name: 'Faye', title: 'Rustwater Works', examine: 'Climbs the Meridian’s ribs without a rope.', uniform: 'salvage', look: ['female', '#e0b898', 'braids', '#8a5a2a', { faceMark: 'freckles' }], says: 'The hull plate is better than anything Halcyon rolls. Two hundred years old and it still won’t rust through.' },
  { id: 'scav-rook', name: 'Rook', title: 'The Bunks', examine: 'Sleeps with one boot on.', uniform: 'salvage', look: ['male', '#6b3f28', 'mohawk', '#4f6f9e'], says: 'Tallow’s three fields sternward, past the Reactor Scar. Don’t go. If you go, don’t go at night. If you go at night, don’t answer roll call.' },
  { id: 'lt-osei', name: 'Lieutenant Osei', title: 'Tallow Forward Post', examine: 'Commands a forward post of one: herself.', uniform: 'command', look: ['female', '#5a3422', 'crop', '#1a1a1a', { augment: 'respirator' }], says: 'Site Tallow is overrun. The Directorate wants it back. I want to know who is wearing our uniforms in there.' },
  { id: 'cantor-ysolde', name: 'Cantor Ysolde', title: 'Pilgrims’ Rest', examine: 'Hums a note under every sentence, and the note never changes.', uniform: 'choir', look: ['female', '#eac0a0', 'long', '#e8e2d4'], says: 'Welcome, pilgrim. The Choir sings to the reliquaries so they sleep. Vesper stopped singing. Now nothing sleeps.', shop: 'choir-stores' },
  { id: 'pilgrim-ruth', name: 'Pilgrim Ruth', title: 'The Choir House', examine: 'Walked all the way round the Massif barefoot. Twice.', uniform: 'choir', look: ['female', '#c8a080', 'long', '#d0d0d0', { bodyType: 'slight', faceMark: 'freckles' }], says: 'The Quiet did not build the Span to live on. They built it to keep something in. Listen to the glass.' },
  { id: 'dr-nakamura', name: 'Dr Hiro Nakamura', title: 'Last of Site Vesper', examine: 'Walked out of Vesper on the night it went silent, and has not stopped shaking.', uniform: 'clinic', look: ['male', '#e0c8b0', 'swept', '#5a5a5a', { augment: 'neuralPort' }], says: 'We were containing the hymn. Then we were singing it. Then I was walking, and everyone else was holding the note.' },
  { id: 'glazier-oro', name: 'Oro', title: 'Glassworks', examine: 'Blows precursor glass into lamps and bells.', uniform: 'workshop', look: ['male', '#a86f4c', 'shaved', '#2a2a2a', { faceMark: 'burnMark' }], says: 'The glass remembers what shape it was. Coax it, don’t force it.' },
  { id: 'brother-ansel', name: 'Brother Ansel', title: 'Refectory', examine: 'Feeds pilgrims and asks nothing back.', uniform: 'choir', look: ['male', '#d8b090', 'crop', '#8a8a8a'], says: 'Soup, bread, silence. The silence is the best part.', shop: 'choir-refectory' },
  { id: 'captain-halloran', name: 'Captain Halloran', title: 'Last Post', examine: 'Commands the last Directorate camp on the Span, and knows it.', uniform: 'command', look: ['female', '#d8b090', 'bun', '#3a2a20', { augment: 'ocularImplant' }], says: 'Last Post. Past here is Site Null, and past Null there is only the Spindle. Nobody has come back from Null with the same file they went in with.', shop: 'last-post-stores' },
  { id: 'cook-perpetua', name: 'Perpetua', title: 'Last Post Mess', examine: 'Has fed every operative who ever reached the Spindle.', uniform: 'market', look: ['female', '#6a4a35', 'braids', '#1a1410'], says: 'Eat. You’ll want something warm in you when you go down.' },
  { id: 'medic-quill', name: 'Medic Quill', title: 'Aid Station', examine: 'Patches up what the Spindle sends back.', uniform: 'clinic', look: ['male', '#c8a080', 'crop', '#3a3a3a'], says: 'Coolant burns, mostly. And people who come back thinking they’re someone else.', shop: 'last-post-aid' },
  { id: 'engineer-saoirse', name: 'Engineer Saoirse', title: 'Field Workshop', examine: 'Keeps the camp’s generators alive with vault glass and swearing.', uniform: 'workshop', look: ['female', '#e0b898', 'undercut', '#a84a2a'], says: 'Vault glass from the Spindle rim. It cuts like nothing else, including you.' },
];

const say = (resident: Resident): DialogueDefinition => ({
  id: resident.dialogueId ?? resident.id,
  entries: [{ node: 'start' }],
  nodes: {
    start: {
      speaker: 'npc',
      text: resident.says,
      options: [...(resident.shop ? [{ text: 'Show me what you have.', effects: [{ type: 'openShop' as const, shopId: resident.shop }], next: null }] : []), { text: 'Goodbye.', next: null }],
    },
  },
});

const npc = (resident: Resident): NpcDefinition => ({
  id: resident.id,
  name: resident.name,
  title: resident.title,
  examine: resident.examine,
  appearance: { ...look(resident.look), uniform: resident.uniform },
  gear: [],
  dialogueId: resident.dialogueId ?? resident.id,
  ...(resident.shop ? { shopId: resident.shop } : {}),
  ...(resident.route ? { route: resident.route } : {}),
  wanderRadius: 0,
});

// Keep the coastal shops intact. A local trader and their counter share
// one catalogue, including any new stock earned by finishing cases.
const localShops: Readonly<Partial<Record<string, string>>> = { 'logistics-uma':'eel-express', 'tech-bo':'rig-lab' };
// Layouts store district-local stops, while server routes use level tiles.
const cityRoute = (id: keyof typeof FLOODLINE_ROUTES) =>
  FLOODLINE_ROUTES[id].map(stop => ({ ...stop, x: stop.x + SPILL_WIDTH }));

const neighbours: readonly Resident[] = [
  { id:'pin-ro', name:'Ro', title:'Backstreet optician', uniform:'workshop', look:['female','#a8664b','undercut','#ee4779',{augment:'ocularImplant'}], shop:'pin-optics',
    examine:'A jeweller’s loupe that screws straight into the socket.', says:'Steady Pin. Holds your aim for you. Used to keep spoons level on the ward. I can still do the spoon thing if you like.' },
  { id:'loop-jax', name:'Jax', title:'Unlicensed audiologist', uniform:'market', look:['male','#603925','braids','#53edb2',{augment:'neuralPort'}], shop:'loop-audio',
    examine:'Both ears are on a lanyard for cleaning.', says:'Hear your own name in the hum of the fridge? Quiet Loop cuts the psychic interference. If you hear mine, tell it I’ve moved.' },
  { id:'aunt-viv', name:'Auntie Viv', title:'Bed broker', uniform:'civic', look:['female','#915c43','bun','#d0c6af'],
    examine:'Twenty keys. They all have the same number.', says:'Pillow Court rule one. Turn the pillow over when you leave. Rule two. If someone turns it back, get out and tell Nell at C4.' },
  { id:'alarm-kez', name:'Kez', title:'Knocker-up', uniform:'courier', look:['male','#dea67f','mohawk','#ef7f22'],
    examine:'Carries a very long pole and a bag of peas.', says:'I wake people for the early tram. Pea against the window. Two if you’re deaf. Since the clinic went dark I’ve been through three kilos.' },
  { id:'sleeper-nell', name:'Nell', title:'Night tenant', uniform:'street', look:['female','#ac7445','crop','#a861ed',{augment:'neuralPort'}],
    examine:'Her bedding is neatly rolled under one arm.', says:'I sold C4 eight hours of sleep. I keep waking up halfway through yesterday.' },
  { id:'washer-mina', name:'Mina', title:'Rinse Row laundry', uniform:'market', look:['female','#8a5537','bun','#ff398d',{augment:'ocularImplant'}],
    examine:'A wooden peg holds her hair up. Tiny socks are embroidered on her cuffs.', says:'I do loads by the kilo. Memories cost extra.' },
  { id:'deckhand-dew', name:'Dew', title:'Riverbus deckhand', uniform:'civic', look:['male','#8a5537','buzz','#e8e2d4',{augment:'jawPlate',bodyType:'broad'}],
    examine:'A little padlock blinks on his throat mic.', says:'Dew writes on his palm. “NO VOICE. ASK MY SISTER MINA.” He points west past the clothes lines.' },
  { id:'runner-pip', name:'Pip', title:'Apron courier', uniform:'courier', look:['female','#d9a37f','braids','#5fd1b8',{faceMark:'freckles'}], route:cityRoute('runner-pip'),
    examine:'Counts the aprons with her good hand. Counts again with the other one.', says:'Six aprons out of EEL, seven back from WASH. Ask Mina about it. Follow the west road south and look for the spinning drum.' },
  { id:'porter-gus', name:'Gus', title:'Clinic porter', uniform:'clinic', look:['male','#6b3f28','mohawk','#17d6ed',{bodyType:'broad'}], route:cityRoute('porter-gus'),
    examine:'Carrying his noodles on a sterile instrument tray.', says:'The clinic pays me for a six-minute break. I spend five of them waiting for CUP to finish arguing with my allergy implant.' },
  { id:'reader-inez', name:'Inez', title:'Meter reader', uniform:'workshop', look:['female','#f6d7c3','undercut','#d8b46a',{augment:'respirator'}], route:cityRoute('reader-inez'),
    examine:'The gauge on her wrist measures water pressure. Today it reads THURSDAY.', says:'See those drums at the outfall? I left a ration in a case up there. If you can get past the sentries, it’s yours.' },
];

const cityResidents = [...RESIDENTS, ...neighbours].map(resident => {
  const shop = localShops[resident.id];
  return shop ? { ...resident, shop } : resident;
});
export const MERIDIAN_NPCS: readonly NpcDefinition[] = cityResidents.map(npc);
export const MERIDIAN_BASE_DIALOGUES: readonly DialogueDefinition[] = cityResidents.map(say);
export const COAST_RESIDENT_IDS: readonly NpcId[] = RESIDENTS.map(({ id }) => id);

type Listing = readonly [itemId: string, price: number, afterQuest?: string];

const store = (id: string, name: string, greeting: string, listings: readonly Listing[], buys = true): ShopDefinition => ({
  id,
  name,
  greeting,
  listings: listings.map(([itemId, price, afterQuest]) => ({ itemId, price, ...(afterQuest ? {afterQuest} : {}) })),
  buysCategories: buys ? ['material', 'consumable', 'equipment'] : [],
  sellRate: buys ? 0.5 : 0,
});

const RATIONS: readonly Listing[] = [['rag-bundle', 4], ['smoked-eel', 8], ['greens-poultice', 14]];

const scrapArmoury = store('kestrel-armoury', 'Salvage Works', 'Scrap issue. Earn the rest.', [['scrap-shock-baton', 30], ['scrap-monoblade', 45], ['scrap-power-hammer', 60], ['scrap-coil-pistol', 40], ['scrap-pulse-carbine', 60], ['scrap-psi-focus', 40], ['scrap-helmet', 40], ['scrap-carapace', 70], ['scav-hood', 30], ['static-crown', 40]]);

const COAST_SHOPS: readonly ShopDefinition[] = [
  CONTRACTS_OFFICE,
  store('kestrel-stores', 'Fish Exchange', 'Sign for it.', [...RATIONS, ['scrap-metal', 4], ['scrap-shock-baton', 30], ['scrap-coil-pistol', 40], ['scrap-psi-focus', 40]]),
  scrapArmoury,
  { ...store('kestrel-mess', 'Eel House', 'Sit, eat.', [['noodle-bowl', 15], ['day-old-loaf', 2], ['basin-eel', 6]], false), listings: [{ itemId: 'noodle-bowl', price: 15 }, { itemId: 'day-old-loaf', price: 2 }, { itemId: 'basin-eel', price: 6 }, { itemId: 'smoked-eel', price: 8, afterQuest: 'names-in-the-bunks' }, { itemId: 'tide-broth', price: 110, afterQuest: 'names-in-the-bunks' }] },
  store('kestrel-parts', 'Net Loft', 'Parts and plate.', [['scrap-plating', 10], ['scrap-metal', 4], ['trace-dust', 6]]),
  store('kestrel-clinic', 'Lifeboat Clinic', 'Dressings and tinctures.', [['greens-poultice', 12], ['hand-leaf-cutting', 9], ['grip-tincture', 30]]),
  store('lines-store', 'Lines Store', 'Bread, string and gossip.', [['day-old-loaf', 2], ['rag-bundle', 3], ['basin-eel', 6]]),
  store('harrow-stores', 'Co-op Stores', 'Co-op prices, co-op rules.', [...RATIONS, ['tide-broth', 110]]),
  store('harrow-apothecary', 'Wynn’s Dispensary', 'Tinctures, salves and honest advice.', [['greens-poultice', 12], ['hand-leaf-cutting', 9], ['grip-tincture', 30], ['reed-tonic', 48], ['null-crown', 150]]),
  store('harrow-smithy', 'Co-op Fab Shop', 'Ferro, rolled by hand.', [['ferro-plating', 30], ['ferro-shock-baton', 120], ['ferro-monoblade', 180], ['ferro-helmet', 150], ['runner-hood', 120], ['ferro-coil-pistol', 170]]),
  store('the-plough', 'The Plough', 'Sit. Eat. Listen.', [['noodle-bowl', 15], ['smoked-eel', 8], ['eel-pie', 40]], false),
  store('ostrowski-bakery', 'Ostrowski’s Protein Bakery', 'Yesterday’s bread, today’s prices.', [['day-old-loaf', 2]], false),
  store('halcyon-stores', 'Juno’s', 'Everything has a price.', [...RATIONS, ['tide-broth', 110]]),
  store('static-bloom', 'The Static Bloom', 'What are you having?', [['noodle-bowl', 15], ['tide-broth', 110], ['culture-cutlet', 80]], false),
  store('halcyon-clinic', 'Sato Clinic', 'Fixes and fittings.', [['greens-poultice', 12], ['amber-tincture', 90], ['culture-salve', 110]]),
  store('night-market', 'Night Market', 'Make an offer.', [['plasteel-plating', 60], ['plasteel-shock-baton', 195], ['plasteel-helmet', 390], ['rigger-hood', 590], ['vigil-crown', 590], ['plasteel-coil-pistol', 390]]),
  store('plaza-arcade', 'Plaza Arcade', 'One credit a go.', [['noodle-bowl', 15]], false),
  store('ninth-noodles', 'Ninth Street Noodles', 'Slurp loudly.', [['noodle-bowl', 15], ['tide-broth', 110]], false),
  store('pawn-and-patch', 'Pawn & Patch', 'Everything has a price. Most things have two.', [['ferro-gauntlets', 85], ['runner-gloves', 85], ['null-conduits', 170], ['plasteel-carapace', 785], ['vigil-longcoat', 980], ['rigger-jacket', 980]]),
  store('glasshouse-bar', 'The Glasshouse', 'No screens.', [['noodle-bowl', 15], ['culture-cutlet', 80]], false),
  store('rustwater-stores', 'Mags’ Post', 'Rations and dressings, no credit.', [...RATIONS, ['tide-broth', 110]]),
  store('hallam-breakers', 'Hallam’s Breakers', 'By weight, not by sentiment.', [['scrap-metal', 3], ['heavy-scrap', 20], ['duralloy-plating', 120], ['duralloy-shock-baton', 365], ['duralloy-helmet', 730], ['slipway-hood', 1090], ['tidewarden-crown', 1090]]),
  store('rust-kitchen', 'Rust Kitchen', 'Bilge broth.', [['tide-broth', 110], ['smoked-eel', 8]], false),
  store('choir-stores', 'Pilgrims’ Rest', 'Take what you need, leave what you can.', [...RATIONS, ['tide-broth', 110]]),
  store('choir-refectory', 'Refectory', 'Soup, bread, silence.', [['tide-broth', 110], ['day-old-loaf', 2]], false),
  store('last-post-stores', 'Last Post HQ', 'Last stores on the Span.', [...RATIONS, ['tide-broth', 110]]),
  store('last-post-aid', 'Aid Station', 'Coolant gel and dressings.', [['greens-poultice', 12], ['red-salve', 220]]),
];

export const SPAN_REGIONS: readonly RegionDefinition[] = [
  { id: 'kestrel-reach', name: 'Kestrel Reach', hubDistrictId: 'kestrel-commons', ground: 'grass' },
  { id: 'harrow-terraces', name: 'Harrow Terraces', hubDistrictId: 'harrowgate', ground: 'grass' },
  { id: 'halcyon', name: 'Halcyon', hubDistrictId: 'neon-row', ground: 'asphalt' },
  { id: 'wreckfield', name: 'The Wreckfield', hubDistrictId: 'rustwater', ground: 'gravel' },
  { id: 'glass-steppe', name: 'The Glass Steppe', hubDistrictId: 'the-choir', ground: 'soil' },
  { id: 'the-spindle', name: 'The Spindle', hubDistrictId: 'last-post', ground: 'concrete' },
];

// The nearby counter is cheaper than a pre-packed dose. BOLT accepts
// materials only, so equipment still goes to Bo for appraisal.
export const MERIDIAN_SHOPS: readonly ShopDefinition[] = [
  ...COAST_SHOPS,
  store('pin-optics', 'PIN · Ro’s optics', 'One careful owner. Keep dry for 24 hours.', [['steady-pin',32],['copper-wire',9]],false),
  store('loop-audio', 'LOOP · Jax’s implants', 'Cash only. No serials. No voices.', [['quiet-loop',32],['scrap-plating',11]],false),
  store('night-doses', 'Night dispensary', 'Night stock requires clearance from Bed 08.', [
    ['greens-poultice',12], ['wake-strip',18,LONG_BLINK], ['grip-tincture',26,LONG_BLINK],
  ],false),
  { ...scrapArmoury, id:'rig-lab', name:'Bo’s Rig Lab',
    greeting:'I buy scrap. I sell spares. I draw the line at spare heads.' },
  store('eel-express', 'Eel Express', 'Six scrip raw. Take it to the cooker by Uma.', [
    ['basin-eel',6], ['day-old-loaf',2], ['noodle-bowl',15], ['smoked-eel',8,UNIT_THIRTEEN],
  ], false),
  store('night-cup', 'Night Cup', 'One bowl per seat. Car zero gets two.', [
    ['noodle-bowl',15], ['smoked-eel',9], [HOTPOT.id,20,'the-last-passenger'],
  ], false),
  { ...store('bolt-exchange', 'Bolt Exchange', 'Feed scrap into the blue slot. Keep your sleeves clear.', [
    ['scrap-metal',4], ['scrap-plating',10], ['copper-wire',8], ['rag-bundle',4],
  ]), buysCategories:['material'] },
  { ...store('patch-counter', 'Patch Works', 'Feed in rag bundles. Every second sleeve goes to the clinic.', [
    ['copper-wire',2], ['scrap-plating',3], [NIGHT_PATCH.id,2,LOST_IN_THE_WASH],
  ], false), currency:{itemId:'rag-bundle',label:'rag bundles'} },
  store('dose-bank', 'Dose Dispenser', 'Report any second heartbeat to MCorp.', [
    ['greens-poultice',14], ['grip-tincture',34,UNIT_THIRTEEN],
  ], false),
  store('med-kiosk', 'MED · Trauma Kiosk', 'Scan either wrist. If they disagree, call Dr Nia.', [
    ['greens-poultice',12], ['hand-leaf-cutting',9], ['grip-tincture',30],
  ], false),
  store('street-supplies','Tram Surplus','Last night’s freight, priced to clear.', [
    ['rag-bundle',4], ['scrap-metal',4], ['day-old-loaf',2],
  ]),
  store('quick-rations','Quick Rations','Exact change returned in the event of a breach.', [
    ['smoked-eel',9], ['noodle-bowl',16],
  ], false),
];
