import type { CharacterAppearance, Uniform } from '../../character/appearance.ts';
import type { DialogueDefinition, DialogueOption } from '../../dialogue/dialogue.ts';
import type { ShopId } from '../../economy/shop.ts';
import type { NpcDefinition, NpcStop } from '../../world/entities.ts';
import { CENTRAL_ROUTES, CENTRAL_X, FLOODLINE_ROUTES, FLOODLINE_X } from './places.ts';

type Look = readonly [physique: CharacterAppearance['physique'], skin: string, hair: CharacterAppearance['hairStyle'], hairColor: string, extra?: Partial<CharacterAppearance>];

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
  readonly shop?: ShopId;
  readonly offers?: readonly DialogueOption[];
  readonly route?: NpcDefinition['route'];
}

const from = (left: number, stops: readonly NpcStop[]): NpcDefinition['route'] => stops.map((stop) => ({ ...stop, x: stop.x + left }));

const RESIDENTS: readonly Resident[] = [
  { id: 'keeper-odile', name: 'Odile', title: 'Block 12 caretaker', uniform: 'civic', look: ['female', '#7a4a30', 'bun', '#d8d2c6'],
    examine: 'Twelve keys on her belt, and one empty hook she keeps polished.', says: 'Lobby, laundry, three floors of flats. MCorp welded the old lift shut and hung a new one under the weld, so this one stops at four. The stairs don’t stop at all. I stopped going up when somebody started coming down.' },
  { id: 'grower-tam', name: 'Tam', title: 'Unit 2, roof gardener', uniform: 'market', look: ['male', '#c98f66', 'swept', '#2f5a3a'],
    examine: 'Soil under every nail. The nearest soil is nine stops away.', says: 'I had trays up on the roof. Good light, clean rain. Then things started nesting between me and them. If you go up, tell the greens I’m sorry.' },
  { id: 'cook-ren', name: 'Ren', title: 'Unit 7, noodles by the door', uniform: 'market', look: ['female', '#e2b48e', 'braids', '#2b1a24'],
    examine: 'She stirs without looking. She is listening to the ceiling.', says: 'Use the cooker, everyone does. Twelve bowls a night, that’s the block. Last month I started finding thirteen washed up.' },
  { id: 'guard-tove', name: 'Tove', title: 'MCorp gate', uniform: 'siteTactical', look: ['female', '#e0b596', 'undercut', '#c9d2dc'],
    examine: 'She watches the stairs, not the door.', says: 'Billing is on two, complaints go to six. Nobody has come back down from six since the meters changed. Be polite, and take a weapon.' },
  { id: 'medic-sab', name: 'Sab', title: 'Trauma desk', uniform: 'clinic', look: ['male', '#8d5a3c', 'crop', '#1d1a22', { augment: 'ocularImplant' }], shop: 'med-kiosk',
    examine: 'Steady hands. One of them came from a catalogue.', says: 'Twenty-four hours, no questions. Well, one question. Did you drink from the tap?' },
  { id: 'tenant-halden', name: 'Old Halden', title: 'Flat B, forty years', uniform: 'civic', look: ['male', '#d9a37f', 'buzz', '#d8d2c6'],
    examine: 'A rent book as thick as a brick, stamped to the last page.', says: 'They named the house after my grandfather. Then they billed me for the letters.' },
  { id: 'tenant-suri', name: 'Suri', title: 'Flat C, four to a room', uniform: 'market', look: ['female', '#a8664b', 'braids', '#33202a'],
    examine: 'Four toothbrushes in her breast pocket, each a different colour.', says: 'Four of us, two beds and one window. We take turns at the window. Tonight it’s mine, and you’re standing in it.' },
  { id: 'scaler-hask', name: 'Hask', title: 'Bolt House scales', uniform: 'workshop', look: ['male', '#b97a52', 'mohawk', '#8a8f98', { bodyType: 'broad' }], shop: 'bolt-exchange',
    examine: 'One boot stands on the scale. It always has.', says: 'I pay by weight. If it climbs back off the scale I pay twice. The loft upstairs is full of things that climbed.' },
  { id: 'barkeep-lune', name: 'Lune', title: 'Night Cup', uniform: 'street', look: ['female', '#f0cdb4', 'undercut', '#ff5fa2', { augment: 'neuralPort' }], shop: 'night-cup',
    examine: 'She polishes the same glass. It is never the same glass.', says: 'Noodles down here, capsules upstairs, sky on the roof. If the machine in the corner calls you by name, don’t put a coin in.' },
  { id: 'dozer-finch', name: 'Finch', title: 'Capsule 4, days', uniform: 'street', look: ['male', '#c98f66', 'swept', '#5c4a78'],
    examine: 'Creases from a pillow, on both cheeks at once.', says: 'Six scrip for eight hours. I dreamt I was awake the whole time. I would like a refund.' },
  { id: 'dispatch-ivo', name: 'Ivo', title: 'Dispatch', uniform: 'courier', look: ['male', '#e8c4a5', 'crop', '#c8702f'],
    examine: 'Pencils behind both ears and a third in use.', says: 'Every parcel gets a number. Thirteen came back unopened this month. Same flat, same handwriting, all addressed to you.' },
  { id: 'listener-wren', name: 'Wren', title: 'Studio 3, radio ham', uniform: 'workshop', look: ['female', '#6b3f28', 'crop', '#9fe0c8', { augment: 'neuralPort' }],
    examine: 'Headphones on. Not plugged into anything.', says: 'Put your ear to the set. Under the static somebody reads out meter numbers. They are tomorrow’s.' },
  { id: 'cook-oh', name: 'Mother Oh', title: 'Canal Court canteen', uniform: 'market', look: ['female', '#dca67f', 'bun', '#c9c4ba'],
    examine: 'Her ladle has a serial number and a service record.', says: 'Soup is free. The bowl isn’t. Bring it back and we’ll call it even.' },
  { id: 'tenant-bram', name: 'Bram', title: 'Flat B, second floor', uniform: 'civic', look: ['male', '#7a4a30', 'swept', '#2a2430'],
    examine: 'He turns the volume up whenever the ceiling creaks.', says: 'There’s quarantine tape across the fourth floor. The council didn’t put it up. It was taped from the inside.' },
  { id: 'presser-tobi', name: 'Tobi', title: 'Night presser', uniform: 'market', look: ['male', '#a5694a', 'bun', '#d86f3c'],
    examine: 'His sleeves are pressed. The rest of him has given up.', says: 'Twelve hours on the irons, then the stairs. Eleven steps going up, twelve coming down. I count every night.' },
  { id: 'purser-otti', name: 'Otti', title: 'Riverbus purser', uniform: 'civic', look: ['female', '#f0c9a8', 'swept', '#3f7fd8'],
    examine: 'A ticket punch on a chain, and a chain on the ticket punch’s chain.', says: 'The boat leaves when the straps match the passengers. We have one strap too many again, so somebody is aboard already.' },
  { id: 'gate-vale', name: 'Vale', title: 'W1 turnstiles', uniform: 'siteTactical', look: ['male', '#603925', 'buzz', '#1b1a20', { augment: 'respirator' }],
    examine: 'He clicks a tally counter once for you. After a moment, he clicks it again.', says: 'Lift’s behind me. Forty went down this week and forty-one came up. If you meet somebody with your walk, take the stairs.' },
  { id: 'controller-dace', name: 'Dace', title: 'W1 duty controller', uniform: 'siteLead', look: ['female', '#dca67f', 'crop', '#e8e2d4', { augment: 'ocularImplant' }],
    examine: 'She has written the date on her palm, and crossed it out.', says: 'Six valves, five readings. The sixth just says TODAY. It has been right every day so far.' },
  { id: 'officer-pell', name: 'Pell', title: 'Customs', uniform: 'civic', look: ['male', '#f0cdb4', 'swept', '#6a4a30'],
    examine: 'White gloves. The left one is full.', says: 'Anything to declare? Teeth count. So do voices. The impound upstairs is closed, it has started declaring itself.' },
  { id: 'stoker-emme', name: 'Emme', title: 'Boiler hand', uniform: 'siteEngineer', look: ['female', '#8a5537', 'mohawk', '#ff8a3a', { bodyType: 'broad' }],
    examine: 'Soot to the elbows, spotless above.', says: 'The boilers are fine. It’s the pipes above that have started arguing. When they agree on something, get out of the building.' },
  { id: 'medic-ono', name: 'Ono', title: 'East bank clinic', uniform: 'clinic', look: ['female', '#e8c4a5', 'bun', '#24303c'], shop: 'med-kiosk',
    examine: 'She takes your pulse from across the room.', says: 'Burns, bites and tap water. If you’re heading for the outfall, buy two of everything. The second one is for whoever carries you back.' },
  { id: 'tenant-lida', name: 'Lida', title: 'Flat A, lock-keeper’s daughter', uniform: 'market', look: ['female', '#c1865c', 'braids', '#a8342e'],
    examine: 'She is listening for the lock gates. They were welded years ago.', says: 'Every night at ten the gates open. They’re welded shut, but they open. The water in the stairwell is how you can tell.' },
  { id: 'barkeep-dov', name: 'Dov', title: 'Quayside kitchen', uniform: 'market', look: ['male', '#a5694a', 'crop', '#d8d2c6', { bodyType: 'broad' }], shop: 'eel-express',
    examine: 'He has never once looked at the sea.', says: 'Eel, eel or eel. The fourth floor used to order in. They still ring down, but nobody has lived there since the flood.' },
  { id: 'tenant-pax', name: 'Pax', title: 'Flat B, crane driver', uniform: 'workshop', look: ['male', '#7a4a30', 'mohawk', '#38c4dc'],
    examine: 'His hands work levers that are not there.', says: 'I lifted a container last week that knocked. Customs signed for it. Now customs knocks.' },
  { id: 'tenant-mae', name: 'Mae', title: 'Flat D, windowsill farmer', uniform: 'market', look: ['female', '#603925', 'bun', '#7fd08a'],
    examine: 'Green thumb. The rest of the hand is catching up.', says: 'Tomatoes, beans and something that turned up by itself. It likes the balcony. It likes me less every day.' },
  { id: 'clerk-ruun', name: 'Ruun', title: 'Cold Store tally', uniform: 'siteSupply', look: ['male', '#e2b48e', 'undercut', '#c9d2dc'],
    examine: 'Frost in the eyebrows, in every season.', says: 'Cold in, cold out, and nothing left overnight. Except the bunk loft. We left four men up there and the count is still four.' },
  { id: 'warden-isk', name: 'Isk', title: 'Harbour Watch', uniform: 'siteTactical', look: ['female', '#935f4a', 'swept', '#eef2f4'],
    examine: 'She salutes the empty berth before she turns to you.', says: 'Three boats on the radar, two in the river. Go up and look for yourself. Then tell me which two.' },
  { id: 'clerk-mireille', name: 'Mireille', title: 'C4 reception', uniform: 'clinic', look: ['female', '#f6d7c3', 'bun', '#3a2f52', { augment: 'neuralPort' }],
    examine: 'She has the voice of somebody reading to a child who is already asleep.', says: 'We buy sleep in lots of eight hours. You will not miss it. That is what everybody tells us, afterwards.' },
  { id: 'dreamer-oriel', name: 'Oriel', title: 'Rental ward, bed two', uniform: 'street', look: ['male', '#a5694a', 'crop', '#cfd6e4'],
    examine: 'Awake. The chart at the end of the bed disagrees.', says: 'Somebody else is using my dream tonight. I can hear them moving the furniture.' },
  { id: 'sleeper-ambrose', name: 'Ambrose', title: 'Bunk 6, first shift', uniform: 'workshop', look: ['male', '#603925', 'buzz', '#2a2430'],
    examine: 'Boots on, coat on, eyes shut. He is talking to you.', says: 'First shift sleeps, second shift sleeps, third shift doesn’t come down any more. We heard them turn the pillows over.' },
  { id: 'tenant-cass', name: 'Cass', title: 'Unit 19, Court 36', uniform: 'market', look: ['female', '#c98f66', 'undercut', '#53edb2'],
    examine: 'Everything she owns fits in the capsule, except her.', says: 'It used to be a tram carriage. Some nights it still pulls away. You wake up three stops down with your slippers on.' },
  { id: 'dealer-quill', name: 'Quill', title: 'The Bright Room', uniform: 'street', look: ['male', '#dea67f', 'undercut', '#ee4779', { augment: 'ocularImplant' }], shop: 'night-cup',
    examine: 'His eyes run a high-score table.', says: 'Play or drink, one hand each. The machines pay out in tokens. The sims upstairs pay out in people, so I’ve locked them. Mostly.' },
  { id: 'surgeon-ilse', name: 'Ilse', title: 'Implant parlour', uniform: 'clinic', look: ['female', '#8d5a3c', 'swept', '#eef2f4', { augment: 'jawPlate' }],
    examine: 'A steady hand, and a spare on a hook behind her.', says: 'Buy the part downstairs from Ro or Jax and I’ll seat it for nothing. I only ask to keep what I take out.' },
  { id: 'broker-nook', name: 'Nook', title: 'Slip House pawn', uniform: 'civic', look: ['male', '#e0b596', 'bun', '#7a5a34'], shop: 'bolt-exchange',
    examine: 'Twelve watches on one arm, all wrong by the same amount.', says: 'I lend on anything with a serial number. That includes the tenants. The bailiffs took the fourth floor and then nobody came for the bailiffs.' },
  { id: 'tenant-roan', name: 'Roan', title: 'Flat B, night shift', uniform: 'courier', look: ['female', '#6b3f28', 'mohawk', '#fa365b'],
    examine: 'She is dressed for work. Her shift ended last week.', says: 'They evicted upstairs with the furniture still in it. Now the furniture paces.' },
  { id: 'smoker-wade', name: 'Wade', title: 'Stilt House smokehouse', uniform: 'market', look: ['male', '#935f4a', 'swept', '#c9c4ba', { bodyType: 'broad' }], shop: 'eel-express',
    examine: 'He smells of eel, applewood and a third thing.', says: 'Twelve hours over the coals and it still tastes of the canal. That’s the charm. If yours blinks, bring it back.' },
  { id: 'fixer-juno', name: 'Juno', title: 'Fixers’ Yard', uniform: 'siteEngineer', look: ['female', '#dca67f', 'crop', '#ffaf2a'], shop: 'rig-lab',
    examine: 'She hums the same note as the machine she is mending.', says: 'I fix what Bo won’t touch. The loft is where I keep what I couldn’t fix. It’s started fixing itself.' },
  { id: 'tenant-vesper', name: 'Vesper', title: 'The Long Cut, upstairs', uniform: 'civic', look: ['female', '#e8c4a5', 'braids', '#bd47ff'],
    examine: 'Her curtains are sewn shut, neatly.', says: 'I took the flat for the view. It was a different view then. Same window, though.' },
  { id: 'collector-hale', name: 'Hale', title: 'Bridge tolls', uniform: 'civic', look: ['male', '#c88a60', 'buzz', '#8a8f98'],
    examine: 'A stamp, an ink pad and no paper anywhere.', says: 'The bridge is free. Standing on it is not. Arrears are upstairs, and arrears are armed.' },
  { id: 'glazier-tamsin', name: 'Tamsin', title: 'Screen Works', uniform: 'workshop', look: ['female', '#b97a52', 'crop', '#9fdcff', { augment: 'ocularImplant' }],
    examine: 'Forty cuts on her hands, all from the inside of a screen.', says: 'Dead screens come in from the dump. I wake them up. The ones in the burn-in room woke up before I got to them.' },
  { id: 'line-rae', name: 'Rae', title: 'Night Express', examine: 'An MCorp badge on a faded transit uniform.', uniform: 'street', look: ['female', '#935f4a', 'crop', '#e44075'], says: 'The Night Express runs through Central to the Spill and back. If you get off and see this platform again, keep your eyes shut until the doors close.' },
  { id: 'courier-max', name: 'Max', title: 'Dispatch rider', examine: 'Their insulated satchel is dripping.', uniform: 'courier', look: ['male', '#be8256', 'mohawk', '#38c4dc'], says: 'Someone keeps ordering a single cup of water from a dead phone. Try picking it up, just up the street.' },
  { id: 'watch-jin', name: 'Jin', title: 'MCorp perimeter', examine: 'A second pulse is visible under the neck seal.', uniform: 'siteTactical', look: ['female', '#e8c4a5', 'bun', '#191824'], says: 'If asked, you were here for a routine filter change. If you hear yourself on the PA, get back in the lift.' },
  { id: 'dr-nia', name: 'Dr Nia', title: 'Exposure specialist', examine: 'Her badge photo is looking over her shoulder.', uniform: 'siteLead', look: ['female', '#92533b', 'braids', '#fff0d7', { augment: 'ocularImplant' }], says: 'I test the water every morning. Sometimes it tests me back.' },
  { id: 'tech-bo', name: 'Bo', title: 'Implant mechanic', examine: 'His prosthetic fingers double as a torque wrench.', uniform: 'siteEngineer', look: ['male', '#c88a60', 'bun', '#432526', { bodyType: 'broad' }], says: 'I keep spares. I also buy scrap.', shop: 'rig-lab' },
  { id: 'agent-sol', name: 'Agent Sol', title: 'Containment response', examine: 'Her helmet camera is covered in black tape.', uniform: 'siteTactical', look: ['female', '#693720', 'mohawk', '#fa365b', { faceMark: 'scarCheek' }], says: 'If a drain asks for your ID, keep walking. We’ve lost two technicians to the same sink.' },
  { id: 'logistics-uma', name: 'Uma', title: 'Eel Express', examine: 'A neat stack of ration chits, all bearing the same number.', uniform: 'siteSupply', look: ['female', '#c1865c', 'crop', '#553b90'], says: 'Raw protein, six scrip. Use the field cooker beside me.', shop: 'eel-express' },
  { id: 'pin-ro', name: 'Ro', title: 'Backstreet optician', uniform: 'workshop', look: ['female', '#a8664b', 'undercut', '#ee4779', { augment: 'ocularImplant' }], shop: 'pin-optics',
    examine: 'A jeweller’s loupe that screws straight into the socket.', says: 'Steady Pin. Holds your aim for you. Used to keep spoons level on the ward. I can still do the spoon thing if you like.' },
  { id: 'loop-jax', name: 'Jax', title: 'Unlicensed audiologist', uniform: 'market', look: ['male', '#603925', 'braids', '#53edb2', { augment: 'neuralPort' }], shop: 'loop-audio',
    examine: 'Both ears are on a lanyard for cleaning.', says: 'Hear your own name in the hum of the fridge? Quiet Loop cuts the psychic interference. If you hear mine, tell it I’ve moved.' },
  { id: 'aunt-viv', name: 'Auntie Viv', title: 'Bed broker', uniform: 'civic', look: ['female', '#915c43', 'bun', '#d0c6af'],
    examine: 'Twenty keys. They all have the same number.', says: 'Pillow Court rule one. Turn the pillow over when you leave. Rule two. If someone turns it back, get out and tell Nell at C4.' },
  { id: 'alarm-kez', name: 'Kez', title: 'Knocker-up', uniform: 'courier', look: ['male', '#dea67f', 'mohawk', '#ef7f22'],
    examine: 'Carries a very long pole and a bag of peas.', says: 'I wake people for the early tram. Pea against the window. Two if you’re deaf. There’s one window at the clinic I’ve been through three kilos on. She still says it’s Monday.' },
  { id: 'sleeper-nell', name: 'Nell', title: 'Night tenant', uniform: 'street', look: ['female', '#ac7445', 'crop', '#a861ed', { augment: 'neuralPort' }],
    examine: 'Her bedding is neatly rolled under one arm.', says: 'I sold C4 eight hours of sleep. I keep waking up halfway through yesterday.' },
  { id: 'washer-mina', name: 'Mina', title: 'Rinse Row laundry', uniform: 'market', look: ['female', '#8a5537', 'bun', '#ff398d', { augment: 'ocularImplant' }],
    examine: 'A wooden peg holds her hair up. Tiny socks are embroidered on her cuffs.', says: 'I do loads by the kilo. Memories cost extra.' },
  { id: 'deckhand-dew', name: 'Dew', title: 'Riverbus deckhand', uniform: 'civic', look: ['male', '#8a5537', 'buzz', '#e8e2d4', { augment: 'jawPlate', bodyType: 'broad' }],
    examine: 'A little padlock blinks on his throat mic.', says: 'Dew writes on his palm. “NO VOICE. ASK MY SISTER MINA.” He points west past the clothes lines.' },
  { id: 'runner-pip', name: 'Pip', title: 'Apron courier', uniform: 'courier', look: ['female', '#d9a37f', 'braids', '#5fd1b8', { faceMark: 'freckles' }], route: from(FLOODLINE_X, FLOODLINE_ROUTES['runner-pip']),
    examine: 'Counts the aprons with her good hand. Counts again with the other one.', says: 'Six aprons out of Eel Express, seven back from WASH. Ask Mina about it. Follow the west road south to the spinning drum, and check the overflow trap on the jetty past it. Finders keepers.' },
  { id: 'porter-gus', name: 'Gus', title: 'Clinic porter', uniform: 'clinic', look: ['male', '#6b3f28', 'mohawk', '#17d6ed', { bodyType: 'broad' }], route: from(FLOODLINE_X, FLOODLINE_ROUTES['porter-gus']),
    examine: 'Carrying his noodles on a sterile instrument tray.', says: 'The clinic pays me for a six-minute break. I spend five of them waiting for Night Cup to finish arguing with my allergy implant.' },
  { id: 'reader-inez', name: 'Inez', title: 'Meter reader', uniform: 'workshop', look: ['female', '#f6d7c3', 'undercut', '#d8b46a', { augment: 'respirator' }], route: from(FLOODLINE_X, FLOODLINE_ROUTES['reader-inez']),
    examine: 'The gauge on her wrist measures water pressure. Today it reads THURSDAY.', says: 'See those drums at the outfall? I left a ration in a case up there. If you can get past the sentries, it’s yours.' },
  { id: 'counter-fenn', name: 'Fenn', title: 'Keeper of the Tally', uniform: 'records', look: ['male', '#c98f66', 'swept', '#d8d2c6', { augment: 'ocularImplant' }],
    examine: 'His lips move whenever somebody walks past. He is counting you.', says: 'Four hundred and twelve thousand and twelve. I say it every morning and every night. It’s when I say it twice that I worry.' },
  { id: 'caller-ilya', name: 'Ilya', title: 'Exchange caller', uniform: 'market', look: ['female', '#e2b48e', 'undercut', '#c8702f'],
    examine: 'She can shout a price across the floor without raising her voice.', says: 'Post what you want or what you’ve got, name a price and walk away. The desk fills it while you’re out. Somebody posted for thirteen left shoes last night. Somebody filled it.' },
  { id: 'locker-sunna', name: 'Sunna', title: 'Locker warden', uniform: 'security', look: ['female', '#7a4a30', 'crop', '#eef2f4'],
    examine: 'One key for every locker in the city. It is always the same key.', says: 'Doesn’t matter which door you open, it’s your shelves behind it. Don’t ask how. I asked how, and they gave me this job.' },
  { id: 'registrar-oda', name: 'Oda', title: 'Registry front desk', uniform: 'records', look: ['female', '#f0c9a8', 'bun', '#3a2f52'],
    examine: 'Three stamps in front of her. BORN, MOVED and one with the word filed off.', says: 'Births on the left, deaths on the right. If you are here about both, take a seat. The big register is two floors up and you may look, but don’t correct it.' },
  { id: 'archivist-noll', name: 'Noll', title: 'Registry count room', uniform: 'records', look: ['male', '#603925', 'buzz', '#8a8f98', { augment: 'neuralPort' }],
    examine: 'He has ink on every finger but one. That finger is very clean.', says: 'Same person, two entries. I’m supposed to strike one out before the week ends. Nobody has told me which one is you.' },
  { id: 'smith-corra', name: 'Corra', title: 'The Commons', uniform: 'workshop', look: ['female', '#935f4a', 'mohawk', '#ffaf2a', { bodyType: 'broad' }], shop: 'bolt-exchange',
    examine: 'Her gloves are older than the building.', says: 'Every bench here is free. Plates from the refinery, gear from the press, medicine from the glass thing in the corner. I sell stock and I buy scrap. Sweep up after yourself.' },
  { id: 'outfitter-perl', name: 'Perl', title: 'Perl’s Outfitting', uniform: 'market', look: ['female', '#c1865c', 'braids', '#5fd1b8'], shop: 'square-outfitters',
    offers: [{ text: 'I’ve mastered a skill. Do you have my mantle?', effects: [{ type: 'grantMasteryMantles' }], next: null }],
    examine: 'A tape measure round her neck. She has already guessed your size.', says: 'Plates if you hit things, a jacket if you shoot them, a coat if they get inside your head. I buy the old kit too. I don’t ask whose.' },
  { id: 'dispatcher-wynn', name: 'Wynn', title: 'Square Clinic', uniform: 'clinic', look: ['male', '#a5694a', 'undercut', '#53edb2'], shop: 'med-kiosk',
    examine: 'Gloves in every pocket, and every one of them is a left.', says: 'Poultices, tinctures and a second opinion, before you go anywhere that bites. If your chart is already filled in, and it’s your handwriting, don’t show me.' },
  { id: 'cook-baptiste', name: 'Baptiste', title: 'The Long Table', uniform: 'market', look: ['male', '#4f2f20', 'bun', '#d8d2c6', { bodyType: 'broad' }], shop: 'night-cup',
    examine: 'He salts the pot, tastes it and salts the floor.', says: 'One table, sixty seats, and you sit next to whoever is there. That’s the rule. We lay one place extra. That’s also the rule.' },
  { id: 'busker-lio', name: 'Lio', title: 'Busker', uniform: 'street', look: ['male', '#dea67f', 'braids', '#bd47ff', { faceMark: 'freckles' }],
    examine: 'A guitar case with four coins and a tooth in it.', says: 'I play the same song every night and it’s a different length every time. The river comes in on the chorus. Stay for that bit.' },
  { id: 'warden-aster', name: 'Aster', title: 'Square watch', uniform: 'siteTactical', look: ['female', '#e8c4a5', 'crop', '#1b1a20'],
    examine: 'She stands so the whole square is in front of her and nothing is behind.', says: 'No fighting on the square. You can go and get hurt at the Outfall like everybody else. Bridges east and west, trams north, river south.' },
  { id: 'sweeper-jo', name: 'Jo', title: 'Square sweeper', uniform: 'civic', look: ['male', '#8d5a3c', 'crop', '#c9c4ba'], route: from(CENTRAL_X, CENTRAL_ROUTES['sweeper-jo']),
    examine: 'A broom, a barrow and a very small notebook.', says: 'Eleven thousand footprints a day and I know most of them. Yours turned up last week. I thought you walked faster than that.' },
];

const say = (resident: Resident): DialogueDefinition => ({
  id: resident.id,
  entries: [{ node: 'start' }],
  nodes: {
    start: {
      speaker: 'npc',
      text: resident.says,
      options: [...(resident.shop ? [{ text: 'Show me what you have.', effects: [{ type: 'openShop' as const, shopId: resident.shop }], next: null }] : []), ...(resident.offers ?? []), { text: 'Goodbye.', next: null }],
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
  dialogueId: resident.id,
  ...(resident.shop ? { shopId: resident.shop } : {}),
  ...(resident.route ? { route: resident.route } : {}),
  wanderRadius: 0,
});

export const MERIDIAN_NPCS: readonly NpcDefinition[] = RESIDENTS.map(npc);

export const MERIDIAN_SMALL_TALK: readonly DialogueDefinition[] = RESIDENTS.map(say);
