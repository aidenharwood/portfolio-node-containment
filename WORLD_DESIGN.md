# World design guide

[The plan for New Meridian](NEW_MERIDIAN.md)

Read this before you add or change a district, a level or anything placed in one. It applies to people and AI agents alike. Every district follows these rules, and there is no exemption list. The rules marked **checked** are enforced by `findContentIssues`: the server will not boot and `npm test` fails when one is broken. The rest is judgement, and reviewers hold changes to it.

New Meridian is the only world. It is one street level, the storeys that stand over it and two underground sites:

| Level | Holds | Depth |
| ----- | ----- | ----- |
| `floodline` | The Spill (x 0–63), Meridian Central (x 64–127) and Floodline (x 128–223), side by side | street |
| `floodline-2` to `floodline-7` | The upper floors and roofs of every building in the three districts | storeys |
| `stillwater` | The W1 Stillwater Works | underground |
| `c4-sleep` | The C4 Sleep Clinic | underground |
| `reception` | MCorp Reception, where new characters start. Nothing leads back into it | underground |

A building people can climb adds one level per storey over the street (see [Storeys](#storeys)).

## What the world should feel like

New Meridian is a rain-soaked company city you cross on foot. MCorp runs the water, the trams and the agency that decides whether a person exists. Read it like an old-school MMO town: walk to work, pick up a rumour, learn a trade, and find a dangerous door around the corner.

- **Everyday first.** Every district has an industry, people who live off it, and a failure of containment that changes their day.
- **Show the destination early.** The Tally, a lit board over a gate, marks the centre from the bridges, a red scanner marks ration access, lit transit boards mark routes, and twin red bars mark quarantine. Colour and silhouette have to work at phone scale without reading the lettering.
- **Big buildings are places.** If a building stands over the street, you can walk into it, and there is something on every floor worth the climb.
- **Underground is enclosed.** A site is rooms joined by links, with rock around it, a rule players can learn and a way out that stays open.
- **Techy, never medieval.** Cut corners, armoured housings, light strips, tinted glass, cables and vents. No timber trim, clay tiles, flower boxes or sash windows.

## Authoring

1. **Maps are drawn with blueprints** (`shared/src/world/blueprint.ts`), never typed as map rows. **Checked.**
2. **The layouts are generated.** `scripts/meridian/` holds the city as drawing code, and `node scripts/meridian/write.ts` writes every file in `content/districts/layouts/`. Change the generator and re-run it. `layoutGeneration.test.ts` fails if a committed layout differs from what the generator writes.
3. **Never draw walls by hand** round a room carved out of nothing: every void tile that touches floor becomes wall. A `building` step names its interior, floor, wall material and doors. A `hollow` step switches the automatic walls off for a map that draws its own, such as a storey.
4. **Everything stands in a room.** Each placement lies in a named room or on a door tile. **Checked.**
5. **Areas are rooms.** An area's id and rectangle match a room. **Checked.**
6. **Name the points other content needs** (arrivals, platforms, landings, recovery) as `anchors`. Other content and tests read the anchor and do not repeat its numbers.
7. **Ids are forever.** Never rename a district, an area or an instance id: saves, quests and flags refer to them.
8. **Dress every room by hand.** Nothing composes a room for you. Read the room's quests, people and name, then place what someone there would really own. Order beats scatter: rows, aisles and corners that follow the walls, a clear walking line, and one or two deliberate exceptions.

## Storeys

A tower, block, clinic or works that rises over the street is a real place, not a model of one. People walk in from the street, find rooms, and climb to every floor the building shows.

- **One level per storey.** Each storey is a level of its own that shares the street's coordinates, so a stairwell sits on the same tile on every floor. Its id is the street's id and the floor number, such as `floodline-2` for Level 2. Its districts lie exactly over the street's districts, and everything outside a building is `void`. `storeyOver` (`world/storeys.ts`) builds the level from the street's.
- **A storey is three tiles high**, floor to floor.
- **Climbs are ordinary objects** (`content/climbs.ts`): stairs, ladders and lifts whose interaction runs `climb`. Each one stands on the same tile on both floors, has floor in front of it and leads back the way it came. **Checked.**
- **Floors are held up.** A storey stands on the building under it and reaches at most eight tiles past its walls, which is enough for a balcony or a canopy. **Checked.**
- **No floor ends in thin air.** Close every edge with a wall, a `barrier` parapet or a `fence` railing. **Checked.**
- **The city stays in view.** From a roof or a balcony the street is still there below, and from the street the lit floors are still there above. People on another storey are out of sight and out of reach.
- **Every floor is for something.** Give each storey its own purpose, people or danger, and make the top the best part. Harder creatures and better stock belong higher up.
- **Draw it as a picture.** A `BuildingPlan` (`scripts/meridian/building.ts`) is one picture per floor: `#` walls, `D` doors, `W` glass, `S` stairs, `L` a lift, `H` a ladder, a letter for each piece of furniture (`furniture.ts`) and a digit in each room that says what the room is. The generator works out room sizes, which way furniture faces and which way each flight goes. The ground floor goes onto the street, every other floor onto its storey. `blockTwelve.ts` is the example to follow.
- **Only small things stay solid.** A stall, booth, kiosk or hut may be one object you walk up to. Anything with a second floor is built from walls and rooms.

## Player scale

**Buildings are built to the player, never as models of buildings.** A character stands 1.8 tiles tall, and the tallest one in the tallest helmet 2.15. `PLAYER_SCALE` (`shared/src/world/playerScale.ts`) holds that and every size that follows from it.

- **Doorways clear everyone.** An opening is at least 2.25 tiles high and 0.8 wide. **Checked** (`playerScale.test.ts` measures dressed characters and drawn doors).
- **A storey is a storey.** Floor to floor is at least 2.75 tiles everywhere. A taller building has more storeys, never smaller ones. **Checked.**
- **Rooms hold people.** A `building` step is at least four tiles across inside, or its map is refused. **Checked.**
- **Never scale a building down.** An object whose model draws a building is listed in `BUILDING_MODELS` with the way a person gets in, is never scaled below 1 and stands on at least two tiles each way. **Checked.**
- **Everything a hand or an eye meets follows.** Sills sit about waist high, window heads level with the doors, railings a tile high and ladder rungs a step apart.
- **A machine is not a building.** Tanks, stacks and masts may be any size, but they never get rows of windows or a little door.

## Windows and glass

- **A window is a hole with glass in it.** You see through it, from both sides, to whatever is really there: a room, the street or the rain. Both sides of a wall agree on where the window is.
- **Glass is tinted, never painted.** No flat lit panels, no pictures of rooms and no silhouettes of people standing in for a room.
- **A window shows what the room is for.** Most are plain, blinded, curtained or slatted. Shopfront glass, with goods and lit signs in it, belongs to a room that trades, at street level, on the side with the door. A room trades when its first theme is `shop` or `canteen`, or when it lists one of those and a shopkeeper stands in it. **Checked.**
- **Frames are machines.** Cut-corner armoured housings, light strips, louvres and panoramic bands. `client/models/walls/glazing.ts` holds the kit.
- **`glass` tiles are screens.** Use them for lobby fronts, partitions and observation rooms. They have posts and a header, block walking and leave the view open.

## Terrain

Ground rises in whole steps of half a tile, from step 0 to step 15. Height shapes where you can walk and what you can see. It adds nothing in combat.

- **Raise ground with steps.** `rise` lifts a shape to one height and `ramp` climbs one step at a time. They go after the ground and before roads and buildings.
- **Two walkable tiles that touch never differ by more than one step.** The upper edge of a drop of two steps or more becomes a `barrier` parapet by itself.
- **Doorways never drop.** A door, exit or link tile beside a drop of two steps stops the blueprint and names the tile. **Checked.**
- **Buildings stand level,** one height for every interior tile. **Checked.**
- **Seams match** within one step where two districts meet. **Checked.**

## Furnishing

`findFurnishingIssues` and `findPlacementIssues` check these inside `findContentIssues`. Fix what they report by moving or turning a piece, or by choosing one that belongs. Never widen a prop's profile to fit one room.

- **Every room has a purpose.** Each room of a furnished district names a theme. A room that is honestly two things adds the second under `also`. **Checked.**
- **Props belong where they stand.** Each has a profile (`content/furnishingCatalogue.ts`, or the city's own in `content/meridian/fixtureKit.ts`): how it stands and which themes it belongs in. **Checked.**
- **A room shows what it is for.** A themed room of 60 walkable tiles or more holds one of its theme's signature pieces (`ROOM_SIGNATURES`). **Checked.**
- **Room floors fit.** `ceramic` is for medical, ward, lab, cold and canteen rooms, `boards` for homes, shops, offices and the like. **Checked.**
- **Doorways stay clear.** Nothing stands on or beside an opening up to six tiles wide, and a wider one keeps a gap of three. **Checked.**
- **Every floor tile can be reached,** and everything players use keeps a free tile beside it. **Checked.**
- **Wall pieces hang on walls, backed pieces back onto something, and seats face something.** **Checked.**
- **No metronome.** At most four of one prop stand on a fixed pitch in a line, unless they are rows by nature, such as beds, shelving or street lamps. **Checked.**
- **Clicking does something.** An object takes a click only if using it opens a service, moves you, gives you something or belongs to a quest. Everything else is scenery, and flavour text goes to the people nearby. **Checked** (`interactionIntegrity.ts`).
- **Large rooms are dressed.** Over 150 walkable tiles, a room holds at least three kinds of object. **Checked.**
- **Street lights line the ways:** a lamp stands beside a road, path or pavement, never in the middle of one. **Checked.**

The rest is judgement:

- **Other people's things are for show.** A cooker in a stranger's flat is a `home-cooker`, which nobody can use. Put a working one where people would share it.
- **Group, don't spread.** Two to six pieces make one scene: a desk with its chair and cabinet, a bench with a plant and a bin. A lone prop needs a reason.
- **Decay is placed, not sprinkled.** Put rubble, barricades and toppled furniture where the story says something happened.
- **Plain models read best.** Give a new prop a clear outline and a few blocks of colour.

## Joining districts

- **Districts meet at exits.** An open exit is at least nine tiles wide. Only a door, a bridge or a gate may be narrower, and it is marked `gate`. **Checked.**
- **No floor opens onto the void.** Every exit meets the floor of its neighbour. **Checked.**
- **Two ways in.** On a level with more than one district, a district has at least two exits. A deliberate cul-de-sac sets `deadEnd`, and a storey is reached by its stairs and lifts instead. **Checked.**
- **Walk first.** Every place can be reached on foot from the arrival point. Trams, ferries and lifts are shortcuts.

## People, creatures and services

- **Safe ground is for people.** People, lockers, shops and platforms stand in `safe` areas. Creatures and gathering spots do not. **Checked.**
- **Creature density stays between 3 and 14** per thousand walkable hostile tiles in a district that has any. A storey may go up to 50, because walls and stairs keep its fights apart. **Checked.**
- **Streets are lived in, not packed.** Each street district has 25 to 50 passers-by: customers at the stalls, people on the benches, and a few commuters crossing the bridges. **Checked** (`shippedCrowd.test.ts`). Residents have names and stories; passers-by have a job and a line or two, and never a quest or a shop. Most stay put. The rest have one clear thing to do.
- **People walk or stay.** A walker follows a straight, clear lane and never stops. Anybody who stops stays for 30 seconds or more. No short pauses and no doubling back between stalls. **Checked** (`routineIntegrity.ts`, `shippedCrowd.test.ts`).
- **People use what is there.** Whoever sits is on a seat, whoever browses, tends or warms their hands faces the thing itself, whoever leans has a wall behind them and whoever chats has company. Nobody shares a seat, waits in a tram terminal or stops outside safe ground. **Checked** (`routineIntegrity.ts`).
- **Walkers go round, and people rest at the kerb.** The through road is one loop, east on the north road and back on the south, so nobody meets head-on on a bridge. People wait on the pavement, not on `asphalt`.
- **Bodies fit.** A creature's whole footprint stands on free floor in one room outside safe areas, and no two homes overlap. Bosses stand in a `multiCombat` area. **Checked.**
- **One centre.** Exchange Square is where people meet. It is safe ground with at least 500 open tiles. The buildings within 16 tiles of it hold at least 6 lockers and 4 exchange terminals, and its district has every workbench, a shopkeeper and a tram stop. The exchange stands there and nowhere else. Give another district its own locker or trader for convenience, never a second centre. **Checked** (`arrivalIntegrity.ts`).
- **A service lives in a building.** Lockers belong in a bank or a lobby and trading desks in an exchange. Neither stands out in the street. **Checked** (`arrivalIntegrity.ts`).
- **Plan a district before you furnish it.** Give it bands or quarters with one job each, a street they face, and a line that ties them together. Central has civic buildings and the station to the north, a row of halls in the middle and open ground to the south, all on one axis from the station doors to the pier. Outdoors, place only what a city puts outdoors: seats, trees, stalls, lamps, water.
- **Roads are for crossing.** Nothing stands on `asphalt` unless it is there to close the road, such as a quarantine barrier. **Checked** (`streetIntegrity.ts`).
- **Everything outdoors stands against something.** Lamps, signs, bins and benches go at a kerb, a wall or the water. Stalls and dispensers back onto one, with two clear tiles in front for the customer. Trees and planters come in rows. In unsafe ground, scrap lies in heaps. An object that belongs in the open sets `stands: 'open'` in its `furnishing`. **Checked** (`streetIntegrity.ts`).
- **Street doors stay clear** for two tiles. **Checked** (`streetIntegrity.ts`).
- **A road goes somewhere.** It meets another road, a bridge or a door. Do not leave a stub.
- **A vehicle needs an owner.** Two courier bikes stand in the city, one where Max works and one outside Dispatch. Never use one to fill a gap.
- **New characters start somewhere quiet.** They start on safe ground outside the centre, with somebody to talk to within 10 tiles, and no locker, exchange or passer-by that close. **Checked.** That place is Reception, a sealed building with one lesson a room. It puts people ashore at Riverside, on the centre’s own steps, with the square in view.
- **The best places are opened by a story.** A dangerous floor or a sealed site that a quest unlocks is listed as a lock ([QUESTS.md](QUESTS.md#locks)). Every way in from outside meets the lock, and the way out never does. **Checked** (`questIntegrity.ts`). Keep enough open ground at every level to train on without one.
- **Everything made can be sourced.** Each recipe's ingredients come from a gathering spot or a creature somewhere in the city. **Checked.**

## Transit

- **Track is drawn, and it connects.** A platform has track within six tiles, and the stations of a line share one connected run of track. **Checked.** The bed is two tiles wide and runs through the platform room and out of it at both ends.
- **A terminal is a room of its own.** Every station stands in a safe room called `tram-terminal`. Nobody stands in it, and it offers no storage, shop, market, crafting or teleport. It is walled apart from its own doors, each at most three tiles wide. **Checked.**
- **A building has a sign of its own, and it never spells out the name.** Name one from `BUILDING_SIGNS` as the `sign` of its `BuildingPlan`. Every building with a street door has one and no two share one. **Checked.**
- **Signs are neon.** Draw one picture in glass tube that shows what goes on inside: a key for flats, a bolt for a scrap dealer, a bowl of noodles for a canteen. Never hang or stand an oversized object on a building.
- **Vary the mounting.** A sign is a tube picture on a wall frame, the same on a roof scaffold, or a dark box with a lit edge. A blade of kana, a stack of letter boxes, a backlit panel or a string of paper lanterns can hang beside it. Neighbours should differ in mounting, picture and colour.
- **One colour a picture, two at most.** The second is for the part that matters.
- **Every sign moves**, in a way that belongs to its picture. **Checked** (`neonBeat.test.ts`).
- **Words on a sign are what the people inside would say**, such as CASH, and are rare. The map and the area label carry the names.
- **Signs stay out of the way.** They keep 2.2 tiles clear over a street and clear the head of anyone on a balcony or a roof. **Checked.**

## Shape language

| Place | Walls and floors | What marks it |
| ----- | ---------------- | ------------- |
| Streets | `asphalt` roads, `paving` pavements, `concrete` yards, `grate` bridges | Scanners, transit boards, wet neon |
| Homes and shops | `cladding` or `blockwork`, with `boards` or `plating` inside | Balconies, shutters, AC units, one neon sign |
| Exchange Square | `paving` in a square grid, two `water` pools on the axis, `grate` at the river | The Tally over its gate, a colonnade with a gallery on top, rows of trees |
| Lobbies and stations | `cladding` with `glass` fronts, `terrazzo` inside | A line of three tram stops, with the one you are at lit up |
| MCorp works | `wall` panels, `plating` floors | Hazard bands, twin red bars |
| Clinics | `wall` panels, `ceramic` floors | Cold light, the watching eye |
| Roofs and terraces | `concrete` or `grate` behind a parapet or a railing | Tanks, dishes, trays of greens |

The smallest room that contains a tile decides what the tile belongs to, and the innermost area decides whether it is safe.

## Adding a place

1. Decide what people go there for, how they find it and what it costs them.
2. Draw it in `scripts/meridian/`, then run `node scripts/meridian/write.ts`.
3. Put its people, objects, creatures and quests in `content/meridian/`, and its levels in `places.ts`.
4. Run `npm run typecheck` and `npm test`, and fix what `findContentIssues` reports.
5. Look at it in the editor (`npm run dev`, then `/editor.html?district=<district-id>`), then walk it end to end in the game, on a phone screen too.
