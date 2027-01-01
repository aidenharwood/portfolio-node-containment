# Architecture

## Principles

1. **The server is authoritative.** Clients send intents (`world.walk`, `world.interact`, `inventory.equip`). The server validates them, simulates, and broadcasts the outcome. A client never decides what it owns or where it stands.
2. **Rules live in `shared`, as pure functions.** Equipping, inventory maths, quest progression, condition checks, pathfinding and character validation take plain data and return new data. The server applies them authoritatively. The client uses the same functions for previews and UI hints (requirement tooltips, quest markers, the derived combat profile) without trusting them.
3. **Content is data, not code.** Items, the new-character kit, NPCs, objects, dialogue, quests, districts and levels are typed records in `packages/shared/src/content`. Behaviour comes from a small vocabulary of **conditions** and **effects**, so most new gameplay needs no new engine code.
4. **One concept per file. Names do the explaining.** The code carries no comments by design. When something needs explaining, rename it or extract a function.

## Data flow

```
 Browser                                   Node server
 ───────                                   ───────────
 input/worldActions ──ClientMessage──▶ net/webSocketGateway (zod-validated)
                                          └─▶ net/messageRouter
                                                ├─ auth/authService
                                                ├─ characters/characterService
                                                └─ gameplay/gameplay ─┬─ dialogueController
                                                                      ├─ interactionController
                                                                      ├─ gearController
                                                                      ├─ chatController
                                                                      ├─ questTracker
                                                                      └─ effectRunner
                                                world/world  (300ms tick: movement, NPC wander, area entry)
 state/worldState ◀──ServerMessage──  world.tick / player.state / dialogue.* / notice
 render/zoneRenderer, hud/*
```

### Protocol (`shared/src/protocol`)

- `clientMessages.ts` holds the **zod schemas**. They are the single source of truth for client-to-server shapes, and the gateway rejects anything that fails to parse.
- `serverMessages.ts` holds a TypeScript discriminated union. Server output is trusted, so it needs no runtime validation.
- Add a message: extend the schema or union, handle it in `messageRouter` (account or roster messages) or `Gameplay.handle` (in-world messages), then listen with `connection.on('<type>', …)` on the client.

### Levels and districts

The world is New Meridian: one street **level** (`floodline`) and two sites under it (`stillwater` and `c4-sleep`), listed in `MERIDIAN_LEVELS` (`content/meridian/places.ts`). A level is assembled from **districts**, each drawn from a blueprint and placed at an `origin`. The street level holds the Spill, Meridian Central and Floodline side by side. `LevelDefinition.connectors` can carry bare maps with no objects between districts.

`WORLD_DESIGN.md` holds the rules for how the world is shaped, drawn and populated.

- **Blueprints** (`world/blueprint.ts`): `drawBlueprint` turns a list of steps (`room`, `building`, `link`, `exit`, `patch`, `pillars`, `track`, `hollow`, `rise`, `ramp`) into the tile map plus named `rooms` and `exits`. Every void tile touching floor becomes a wall, unless a `hollow` covers it. The upper edge of a drop of two height steps or more becomes a `barrier`. Painted tiles are applied last, over walls too.
- **Layouts** (`world/layout.ts`): every district is a JSON file, `content/districts/layouts/<district-id>.json`, checked against `DISTRICT_LAYOUT_SCHEMA` (`world/layoutSchema.ts`) when it loads. It holds the blueprint `steps`, a sparse layer of painted `tiles`, every placement (areas, anchors, objects, assemblies, NPCs, creatures, lights, decals, set-pieces) and the dressing settings. Positions are room-relative (`{ room, dx, dy }`), on an exit or link tile, or absolute. `buildDistrict` draws the blueprint, resolves the positions and calls `furnish`, which lays the set-pieces and stands a crowd in the rooms that ask for one. A bad file fails with the district id and the JSON path. `printLayout` writes the one canonical form. Shipped layouts are built without that check (`buildShippedDistrict`), because every page and every worker builds them: `findLayoutIssues` runs it when the server boots and in the tests.
- **The layouts are generated.** `scripts/meridian/` draws the city in code: `drawing.ts` is the pen (`paint`, `put`, `person`, `enemy`, `area`, `footbridge`), and each district has a file. `node scripts/meridian/write.ts` writes every layout and their index (`LAYOUT_SOURCES`). `layoutGeneration.test.ts` regenerates into a temporary folder (`LAYOUT_OUT`) and fails if a committed file differs.
- **Storeys** (`world/storeys.ts`): a building people can climb has one level per storey. A storey level names the street level it stands `above` and its `index`, shares the street's coordinates, places its districts exactly over the street's, and is `void` outside the buildings. `storeyOver` builds one from the street and `stackOf` lists the whole stack.
  - Climbing is a `climb` effect on an ordinary object (`content/climbs.ts`). `World.landingOf` keeps the climber on the same tile if that is floor on the other storey, and otherwise puts them in front of the object. A transfer inside a stack keeps the player's layer.
  - `findStoreyIssues` (`content/storeyIntegrity.ts`) checks that floors are held up, that no floor ends in thin air and that every climb leads back.
  - Players on different storeys are on different levels, so they neither see nor reach each other.
- **Viewing** (`world/planModel.ts`, `client/src/editor/`): `npm run plan -- <district> [room]` prints a district as text with its issues. The dev-only page `/editor.html` shows it as a 2D plan beside a free-camera 3D view built on the game's own renderer, lists every issue `findContentIssues` reports for it and marks them on both views. The view lives in the URL, so a link reopens it exactly.
- **Editing** (`client/src/editor/`): the same page is a map editor. Its Edit mode changes any district through pure edits (`edits.ts`), each of which rebuilds the district and refuses a change that would not load. An `EditorDocument` holds the edited layouts with undo and redo. Clicks become edits in `EditController`; `hitsAt` decides what a click selects. Saving posts to a dev-only Vite endpoint (`editorSave.ts`), which validates and builds the layout, writes it with `printLayout`, and stops Vite reloading the page so undo survives. Check runs `findContentIssues` on `contentWith(...)`, the game content with the edited districts swapped in and every level resolved again. The generator owns the shipped layouts, so carry a change worth keeping back into `scripts/meridian/`.
- **Anchors:** a district names the points other content needs (tram platform, landings, spawn, recovery) in `anchors`. Level spawns, tram stations, teleports and tests read those.
- **Footprints** (`world/districtFootprint.ts`): `footprintsOf(level)` gives the box round the tiles each district owns and a label point. `areaGoal(level, area)` gives a quest's `enterArea` goal as a walkable tile the area's own district owns.
- **Checks:** `findWorldDesignIssues` (`content/worldDesignIntegrity.ts`) enforces blueprint-drawn maps, placements inside rooms, exit widths, no floor open to the void, two ways in, creature density, connected track and fixtures against walls. `findPlacementIssues` (`content/placementIntegrity.ts`) and `findFurnishingIssues` enforce the furnishing rules against the catalogue (`content/furnishingCatalogue.ts`). `findStreetIssues` (`content/streetIntegrity.ts`) keeps roads, street doors and counters clear and stands everything outdoors against a kerb, a wall or the water, by the `stands` of its furnishing profile. `findArrivalIssues` keeps a locker, an exchange terminal and a shopkeeper where new characters arrive.

- District content is authored in **district-local** coordinates. `resolveLevel` (`world/levelLayout.ts`) stamps everything onto one `LevelLayout` and offsets every placement into level coordinates. The result, a `ResolvedLevel`, is what the server and client run on. `GAME_CONTENT.levels` holds them.
- `LevelLayout.districtAt(point)` says which district a tile belongs to, and `toLevelPoint` and `toLocalPoint` convert positions.
- Positions in effects and quests stay district-local (`{ districtId, position }`). `locate(content, districtId, local)` turns one into a `WorldLocation` (`{ levelId, position }`).
- A teleport within the same level moves the player in place without re-entering. A teleport to another level leaves and re-enters.
- An area is identified by its district and area id together, so area ids may repeat across districts.
- `findLevelIssues` (`content/levelIntegrity.ts`) rejects overlapping placements, walkable tiles that cannot be reached from the level spawn (walking, through a same-level teleport, by tram or by a climb), duplicate instance ids on a level, and spawns, teleports or recoveries that land on an unwalkable tile.
- Character records store their location district-local, `{ districtId, position }` (`server/src/characters/storedLocation.ts`), so districts can move on a level without moving anyone. `restoreLocation` resolves it on load. A character saved somewhere that no longer exists, or on a tile that is no longer walkable, wakes at that district's `recovery` point, and failing that where new characters arrive. Items the content no longer knows are set aside on the record (`setAside`) and handed back if it ever knows them again. Skill experience is saved with the curve it was earned on (`skillCurve`); a record from the curve before is converted on load, so it keeps every level (`retiredSkillCurve.ts`).

### How the content is laid out

- `content/catalog/` holds the world-neutral assets: gear ladders, materials, food and kits, recipes (`items.ts`), gathering nodes and crafting stations (`nodes.ts`), the furnishing kits (`cityKit.ts`, `streetKit.ts`), trams, uniques, mastery mantles, currency, the storage locker (`services.ts`), and the creature and dialogue helpers.
- `content/meridian/` holds the city itself: places and levels (`places.ts`), objects, people, shops, creatures, transit, its furnishing profiles (`fixtureKit.ts`) and the quests in `quests/`.
- **No engine rule names a district, quest or item of the world.** The content names its own centre (`GameContent.centre`, an area of a district), where the player exchange stands.
- **Furnishing kit.** Props, prefabs and room signatures are registered by content with `registerFurnishingKit` (`content/furnishingKit.ts`) before any district that uses them is built.
- **Test fixture world.** Engine tests run against `FIXTURE_CONTENT` (`packages/shared/test/fixtures/world/`, imported as `@containment/shared/fixtures`), a small world that exercises every system. `shippedContent.test.ts` checks the real content separately.
- The world map is fully charted from the start. Tram stations are the one thing a player still has to find.
- `npm run bench:tick [players…]` measures the tick with that many players wandering on one layer of the street level. Run it before raising a level's `capacity`.

### Doors

A world object with `door: { conditions }` (`shared/src/world/doors.ts`) is a player-bound door set into a doorway between two areas on the same level. Use one instead of a teleport whenever both sides are on one level.

- The shared walkability grid always treats a door as shut, so creatures and anyone without access are blocked.
- A door is open for a player who meets its conditions, or who has opened it before (the `door-opened:<objectId>` flag), so losing a key never traps anyone. `openDoorsOf` lists them, `World.walk` and `approach` path through them, and `SelfState.openDoors` tells the client.
- Interacting with a door walks the player through it (`pathThroughDoor`). The interaction's effects run only on the first opening, and its `failureText` is the locked message.
- The client slides a door into the floor while you stand near one that is open for you. Other players see it shut.
- `findLevelIssues` counts every door as open when checking reachability.

### Place locks

A `PlaceLock` (`shared/src/world/placeLocks.ts`, listed in `content/meridian/locks.ts`) closes whole areas to a player until its conditions hold, usually a flag that a quest step sets. Use one for a storey or a site, which people enter by climbing or riding. Use a door between two rooms on one level.

- The server asks `Gameplay.turnedAway` wherever a climb or a `teleport` effect would land. A refusal says who to talk to. Recovery, trams and going back out never ask.
- `SelfState.closedPlaces` lists the locks still shut, and `transitHops` leaves out any hop that lands behind one, so a route never leads to a door that will not open.
- `findQuestIssues` checks that something sets each flag and that every way into a locked area lands on the lock.

### Safe areas

An area with `safe: true` is non-hostile ground.

- Creatures path, wander and walk home on `LevelInstance.creatureGrid`, which treats safe tiles as walls, so they never enter one.
- A creature never aggroes a player in a safe area, and a creature whose target steps into one gives up and walks home, healing as it would past its leash.
- A player standing in a safe area must step out before they can attack, so nothing is sniped from safety.
- `findSafetyIssues` (`content/safetyIntegrity.ts`) requires every NPC to stand in a safe area and every creature to be placed outside one.

### Quest guidance

Every world guide follows one quest: the tracked quest, or the first active quest (tutorial, then main, then side) when nothing is tracked (`trackedQuest` in `shared/src/quests/questGuidance.ts`). With no quest active, it follows `storyLead`: the next main quest whose prerequisites are met, towards whoever offers it. While a side quest is tracked and no main quest is under way, the tracker names that lead on a line of its own. Only one quest is ever tracked: `QuestTracking` holds a single quest id, and tracking another quest replaces it. Tracking lives on the client per character, and changing it re-derives the markers and re-plans the route at once. The HUD objective tracker shows only the tracked quest too. Other active quests stay in the journal (`activeQuests`) but put nothing in the world.

- The tracked quest draws a walking route on the floor from the player to the nearest objective target (`routeGoals` in `shared/src/quests/questRoute.ts`, planned by the client's `GuidanceRoute` and drawn by `RouteLayer`). Targets in the player's own district are tried first. Live NPC and creature positions win over their placements. The route is re-planned when the player changes tile, when quest state or tracking changes, and every 2.5 s otherwise. A search runs 1,500 nodes a frame (`PathSearch`, with room for the whole island), so a route across the Span appears after a few seconds without a hitch; it is joined to wherever the player has walked meanwhile. Straying from a long route joins it again and plans it afresh at most every 2.5 s, and a target with no route is not searched for again on every step. When no target can be reached on foot, `planTransit` (`shared/src/quests/questTransit.ts`) searches the walkable regions of every level (`walkRegions`) joined by `transitHops`: tram rides to discovered stations and teleport objects the player may use (`SelfState.openPassages`, from `isPassageOpenFor`). The route then leads to the first tram platform or lift on the way, and the objective tracker says what to take next. Objectives with no world target (`equipItem`, `useItem`) draw no route. An `obtainItem` objective leads to the item's nodes and sellers, or, when it names creatures in `from`, only to those creatures.

The world markers below also follow only the tracked quest, apart from the gold quest-offer marker:

- NPCs show a blue marker when they are an objective and a gold one when they offer a quest (`npcQuestMarker`).
- Objective objects get a pulsing ground ring (`objectiveObjectIds`), including every node and station a `gather` or `craft` objective needs.
- Objective creatures get a red target marker (`objectiveCreatureIds`).
- `enterArea` objectives raise a light beacon in the middle of the target area when it is on the current level (`objectiveAreas`).
- The world map outlines districts holding the tracked quest's objectives (`objectiveDistricts`), and stops outlining the sellers of something to equip or use once the player holds it.

A step with `either: true` is done when any one of its objectives is, and applies the matching entry of `outcomes`. A `defeated` event says whether the creature was `contained`, so a step that offers both records the right one for the container and for everyone who helped. *Vacant Possession* ends on one: two signals from the same ledger, each with its own outcome. Where a person has several dialogues, the latest one whose conditions hold after a quest wins, so list an aftermath after the quests it should outlast.

When a step is taken out of a shipped quest, name the step that follows it in `retiredSteps`, so that anyone saved on it carries on from there (`realignedProgress`). `Gameplay.enterWorld` realigns a save before anything else can raise a quest event, or the event would be counted against the wrong step.

### Tick model

`World.tick()` runs every 300ms on `startTickTimer`, which schedules each tick against a fixed grid so the cadence does not drift the way `setInterval` does. For each level layer with players it:

1. walks residents and passers-by round their routines (see Routines), and advances NPC and creature wander paths in **watched** chunks,
2. moves each player one tile along their path and fires `onAreaEntered` for newly entered areas,
3. sends each player their chunk changes and a `world.tick` holding only the movements they can see (see Interest management),
4. resolves pending interactions for players whose path has finished (`onPathCompleted`).

The client plays each step from the previous tile to the new one over one tick, or over as many as the movement says in `ticks` (`state/motionPlayback.ts`):

- **`TickClock`** learns the server's tick phase from `world.tick` arrivals, so each step is timed on the tick grid rather than on its jittery arrival time. It keeps a decaying envelope of how late ticks arrive.
- **`Motion`** queues each entity's steps. Rendering runs behind real time by the clock's delay (at least 10ms, at most a third of a tick), so on a normal link the next step is already queued when the current one ends. Walking stays continuous and the walk pose holds across tiles. A step that arrives later than that starts from where the entity stands rather than jumping ahead.
- `entity.to` is always the latest authoritative tile for game logic; `entity.motion` is only for drawing.

### Headings and focus

People and creatures carry a `Heading`, the exact direction they last stepped or turned, as an offset in tiles (`headingBetween` in `world/geometry.ts`). It is sent with every movement and snapshot, so somebody who stops keeps facing the way they were travelling, diagonals included. The four-way `Facing` is for things placed on the map. A creature's `facing` is its heading rounded by `facingOf`, which aims its line and cone telegraphs.

`Player.focus` is the creature a player is fighting. At the end of each tick `World.shareFocus` turns standing players toward their focus and sends `world.entityFocus` when it changes; snapshots carry it for anyone who arrives later. On the client `WorldState.headingOf` decides which way to draw an entity: along its step while it moves, toward its focus as that moves, and otherwise along its last heading.

### Routines

An `NpcPlacement` can carry a `routine`: a loop of stops, each with a tile, a wait and optionally something to do there (`shared/src/world/routine.ts`). `followRoutine` (`server/src/world/routineWalk.ts`) plays it.

- **Activities** are `sit`, `perch`, `sweep`, `browse`, `tend`, `chat`, `lean` and `warm`. A seated stop is the seat's own tile: people walk to the free tile in front of it, step on, and get up the same way. They face the way the seat does.
- **Pace.** People on a routine stroll at one tile every `STROLL_TICKS_PER_TILE` ticks, half a player's pace. A diagonal step takes one tick more (`strollTicks`), so they keep the same speed on corners. Each movement carries its length as `ticks`.
- **No short pauses.** A stop is either walked past (`waitTicks: 0`) or stayed at for `SHORTEST_STAY_TICKS` or more, so nobody walks in fits and starts.
- **Manners.** A walker waits a moment behind somebody going the same way, goes round anybody else if that costs only a few tiles and squeezes past if not, and skips a stop that somebody is already standing on. They never block a player.
- **On the wire.** `world.entityActivity` says what somebody starts or stops doing, and snapshots carry it for anyone who arrives later. A step ends an activity by itself, so nothing is sent for that.
- **Players at work.** Gathering and crafting show as the activity `work` (`Player.occupation`, sent by `World.shareOccupations` at the end of each tick). For as long as it lasts the rig stoops, stows whatever weapon is worn and holds a service tool. The `work` cue adds a stroke on top.
- **Whole level.** Routines run in unwatched chunks too, or walkers would pile up just outside every player's view.
- **Passers-by** (`isPasserBy`) have `greetings` instead of a dialogue. Greeting one makes them stop, turn and say the next line overhead. Seated people answer without getting up.
- `findRoutineIssues` (`content/routineIntegrity.ts`) checks every stop: reachable, safe, passed or properly stayed at, a real seat to sit on, something in front to use, a wall to lean on, somebody to talk to, and one person to a seat.

### Interest management

Levels are split into 32 × 32 tile chunks (`world/chunks.ts`). A player's **interest set** is the 3 × 3 block of chunks around the chunk they last received (`Player.interestChunk`).

- **Broadcasts:** every broadcast is `LevelInstance.broadcastNear(point, message)`, which reaches only players whose interest set contains that point's chunk. This covers chat, combat, gear changes, depletion and ground items.
- **Entering a level:** `world.entered` carries only the entities, ground items and depleted objects in the interest set.
- **Crossing chunks:** `syncInterest` sends `world.chunksLeft`, and the client drops everything in those chunks. It then sends `world.chunksEntered` with the newly visible entities, ground items and depleted objects.
- **Moving entities:** `publishMoves` gives each observer a tick only for entities its client already knows about. It sends `world.entitySpawned` for an entity that comes into view and `world.entityDespawned` for one that leaves.
- **Dormancy:** a chunk is watched while it is in any player's interest set. Creatures and wandering NPCs in unwatched chunks don't wander, chase or aggro, but respawn and depletion timers keep running. A creature whose target leaves its interest drops the target. If no one is watching it, the creature is reset at home at full integrity.
- **Range limits:** walk, interact and engage targets must be inside the player's interest set, and the server ignores them otherwise.

### Interactions

When a player clicks an NPC or object, `InteractionController.request` stores a `PendingInteraction` and paths to a tile **cardinally adjacent** to the target. On arrival the player faces the target and the interaction executes:

- **NPC:** opens dialogue.
- **Object:** checks `conditions`, honours `oncePerCharacter` (backed by a character flag), applies `effects`, then raises an `interactedWith` quest event.

### Quests

`shared/src/quests` is pure.

- **Event objectives** (`talkTo`, `enterArea`, `interactWith`, `signal`) count events.
- A `defeat` objective with a `style` counts only kills made with a weapon of that style: the `defeated` event carries the killer's style, and credit shared with party mates carries none.
- **State objectives** (`obtainItem`, `equipItem`) are re-read from a `QuestStateProbe` on every evaluation, so dropping an item un-completes them.
- An event advances **only the current step**. Talking to an NPC to finish step 3 never also satisfies a `talkTo` for the same NPC in step 4. State objectives in the new step are evaluated immediately, so steps that are already satisfied chain through.

`QuestTracker` wires the pure engine to players: it applies `onComplete` effects and rewards, and starts follow-up quests.

**The opening quest** (`content/meridian/quests/proofOfExistence.ts`) never leaves Reception, a level of its own (`scripts/meridian/reception.ts`). Each lesson sets a flag, and each flag opens one player-bound door, so the rooms come in order and anybody can walk back. The boat at the end is a teleport to `newCharacter.releaseLocation`. Nothing leads from there to the rest of the story: with no quest under way the tracker says where to look for one.

**Tiers** (`QUEST_TIER_INFO`) give a quest its name and its quest points. `needs` lists what to bring and `unlocks` what it opens, for the journal. Quest items a quest hands out or asks for (`itemsHandledBy`) are cleared from the pack when it ends.

**Checks:** `findQuestIssues` (`content/questIntegrity.ts`) wants a tier on every quest, no requirements on a novice one, quest points that can be earned, and no one-time objects as objectives. `server/test/questRuns.test.ts` plays every quest from Reception to the last on a real server, through the real dialogue, twice: once with the first answer to everything and once with the last.

**Returning characters:** `withStartingQuest` marks the opening quest as done for anybody who has ever finished a quest, retired ones included, without paying for it. They stay where they were, or come ashore at `releaseLocation` when that place is gone. Anybody who never finished one starts in Reception with whatever they were carrying. Quests the game no longer knows stay on the record and count for nothing.

**Questlines** (`MERIDIAN_QUESTLINES` in `content/meridian/quests/index.ts`) group quests for the journal. A questline is `main` (a chapter of the storyline) or `side` (a run of related errands), and lists its quests in story order. Every quest belongs to exactly one questline of its own kind (`tutorial` and `main` quests in main questlines, `side` quests in side ones), which `findContentIssues` enforces. The journal shows Main storyline and Side quests sections, each split by questline, and folds away questlines that are finished. Add a new storyline or quest chain by adding a questline.

### Combat

The pure rules live in `shared/src/combat/combatMath.ts`: attack profiles, hit chance, damage rolls, range and sightline checks, and XP per point of damage. `server/src/gameplay/combatController.ts` runs them each tick, after movement:

- **Players:** a player with a `combatTargetId` chases the target until `isWithinAttackRange` (melee needs cardinal adjacency; ranged and psionic need distance and line of sight via `world/lineOfSight.ts`). They then attack every `speedTicks`. Damage awards XP quietly through `EffectRunner.awardExperience`.
- **Creatures:**
  - Aggressive creatures pick the nearest visible player inside `aggroRadius`.
  - Any creature retaliates when attacked.
  - A creature dragged past `leashRadius` walks home and heals.
  - A defeated creature plays a death animation for 3 ticks, despawns, and respawns after `respawnTicks`. Loot rolls go straight to the killer's inventory, and a `defeated` quest event fires.
- **Incapacitation:** an incapacitated player is moved to the `recovery` location of the district they fell in (or the level spawn) at full integrity.
- **Regeneration and auto-retaliate:** integrity regenerates 1 point every 20 ticks once out of combat. A player who is idle when attacked fights back automatically.

**Combat triangle:** melee beats ranged, ranged beats psionic, psionic beats melee. `COMBAT_STYLE_INFO` in `weapons.ts` gives each style its skill (Close Quarters, Marksmanship, Psionics), offence stat (Power, Accuracy, Focus), defence stat (Armor, Deflection, Cognitive Ward) and armour line (Bulwark, Skirmisher, Warden). A creature attack rolls against the player's defence for its style (`defenceAgainst`). A creature's optional `guard` names the line it fights like: `creatureDefence` raises its Defence against the styles that line resists and lowers it against the style that beats it, and `weaknessOf` names that style, which the hover bubble shows. Creatures without a guard are neutral.

Creatures are content (`content/meridian/creatures.ts`) placed through `DistrictDefinition.creatures`. Consumables are `item.consumable`. Quests use `defeat` and `useItem` objectives.

**Boosts** (`shared/src/character/boosts.ts`) are extra levels in one fighting skill for a while: Close Quarters, Marksmanship, Psionics or Fortitude. The type allows one skill for each item, and `deriveCombatProfile` adds the levels, so +5 Marksmanship does what five more levels would and touches nothing else. Fortitude therefore raises every defence and maximum integrity. Two boosts to one skill count as the stronger (`boostedLevels`). Levels a boost adds do not count toward gear, quests or combat level.

**Footprints:** a creature's `size` is 1 or 2 (`shared/src/world/footprint.ts`), and its `position` is the north-west tile of its footprint.

- Range, melee adjacency, aggro distance, line of sight and `CONTAINMENT_REACH` are measured between the nearest tiles of two bodies (`isBodyWithinAttackRange`, `bodyDistance`). Nobody attacks from inside a body, so a player standing under a 2×2 creature steps out first.
- Creatures path on `LevelInstance.creatureGridFor(size)`, where a tile is open only when the whole footprint fits, so a 2×2 cannot use a 1-wide gap.
- **Body blocking:** creature bodies block other creatures, never players. `LevelInstance` keeps a body occupancy map, rebuilt each tick and updated on every creature move. Paths plan around 2×2 bodies; a creature whose next step is held by another body waits a tick and repaths around every body.
- Wander never stops on a chokepoint (`isWanderDestination`), and respawns and summons take the nearest free anchor (`freeAnchorNear`).
- Loot from a large creature drops on its footprint tile nearest the killer. The client centres and scales the rig by size (`WorldState.bodyPosition`).

### Containment

Some quests want a creature alive. It is part of the story and not a skill: a `contain` objective is all it takes, on any creature, and there is nothing to train or to carry. The rules live in `shared/src/combat/containment.ts`.

- **When:** `awaitsContainment` says whether an active step wants a creature alive. Only then does the client offer Contain, and only then does the server allow it.
- **Pulled blows:** while a quest wants the target alive, the player's hits never take it below 1 integrity, and they hold fire once it is at a quarter of its integrity (`isWeakened`). Attacking it again while fire is held (`finishingTargetId`) finishes it. Attacking a weakened creature after fire was released (by walking off, say) holds fire again first, so stepping out of a telegraph never ends something the player meant to take alive.
- **Client:** `state/capture.ts` tells the menu and the overhead bar what to show. Contain comes first once the creature is weak, so a plain click does it. A contained creature spins down inside a shrinking field instead of falling.
- **Server:** `world.interact` on a creature with `CONTAIN_INTERACTION` calls `CombatController.contain`, which validates, chases into `CONTAINMENT_REACH` with line of sight and defeats the creature with `containedBy`. It pays what a kill pays, and raises a `contained` quest event.

### Boss encounters

A creature's optional `encounter` (`shared/src/combat/encounters.ts`) lists typed mechanics and integrity phases. Bosses have no bespoke code.

| Mechanic | What it does |
| --- | --- |
| `telegraph` | Marks tiles (`line`, `cone`, `ring`, `body`, `circleOnTarget`) for `windupTicks`, then rolls an attack against every player still on them. |
| `summon` | Adds transient creatures near the boss, once or every `everyTicks`, up to `maxAlive`. Adds give XP, drop no loot and never respawn. |
| `hazard` | Seeds tiles near the boss that spread over the fight and burn players on them for a flat `damagePerTick`. |
| `enrage` | Divides the attack interval by `speedFactor` once `afterTicks` have passed. |

- **Phases:** each `EncounterPhase` starts below a fraction of integrity, can swap `attack` and `guard`, and `enables` mechanics that start inactive. Phases only advance within a fight.
- **Server:** `EncounterController` runs from `CombatController.updateCreature` while the boss has a target, starting at most one telegraph at a time. Telegraphs and hazards hit every player on their tiles and ignore single-way combat. A boss and its own adds count as one fight for single-way combat, so an add hitting the player never makes the boss drop them when the fight drifts out of its multi-combat arena. Losing the target, walking home, a reset at home, defeat, containment, or the boss's chunk going unwatched all clear the encounter and despawn its adds.
- **Protocol:** `encounter.telegraph`, `encounter.resolved`, `encounter.hazard`, `encounter.phase`, `encounter.enraged` and `encounter.cleared`. Snapshots carry `phase` and `enraged`, and a player whose interest gains a boss mid-fight is sent its live telegraphs and hazards.
- **Client:** `render/encounterLayer.ts` fills telegraph tiles towards impact and colours hazards by kind. The target panel shows a pip per phase, phase announcements appear as notices, and an enraged boss wears a red mark.
- **Integrity:** `findEncounterIssues` requires telegraph windups of at least 3 ticks (4 for `body` and `ring`), a telegraph `maxHit` within the tier's share of a reference integrity (`telegraphHitCap`), descending phase thresholds, known `enables` ids, summons that exist and are weaker non-bosses, hazards that fit their room, and a multi-combat area for any boss with telegraphs or hazards.

### Weapons

A weapon is `equipment.weapon`: a `kind`, a `range` and `speedTicks`. `WEAPON_KIND_INFO` in `shared/src/combat/weapons.ts` gives each kind its display name, style, grip, attack motion, projectile and damage scale. The kinds keep short internal keys; players see the sci-fi names (the maul is a Power Hammer, the blade a Monoblade, the rifle a Rail Rifle):

| Kind | Grip | Style | Motion | Projectile | Notes |
| --- | --- | --- | --- | --- | --- |
| knife | one-handed | melee | stab | | 3 ticks, light hits (×0.75) |
| baton | one-handed | melee | strike | | a little Armor from the side grip |
| blade | one-handed | melee | slash | | |
| maul | two-handed | melee | slam | | |
| polearm | two-handed | melee | lunge | | reach 2 in a straight line |
| cleaver | two-handed | melee | cleave | | 7 ticks, the heaviest single hit (×1.45) |
| pistol | one-handed | ranged | snap shot | dart | 4 ticks (×0.88) |
| needler | one-handed | ranged | burst | dart | 3 ticks, range 4, light hits (×0.62) |
| carbine | two-handed | ranged | shoulder shot | bolt | (×1.1) |
| rifle | two-handed | ranged | heavy shot | tracer | 7 ticks, range 9 (×1.45) |
| scattergun | two-handed | ranged | blast | pellets | range 3 (×1.15) |
| focus | one-handed | psionic | channel | pulse | |
| resonator | two-handed | psionic | invoke | wave | 6 ticks (×1.3) |

- **Damage scale** multiplies the rating before it becomes a max hit, so fast weapons hit lighter and slow ones harder. `weapons.test.ts` keeps damage per tick within a band across kinds.
- **Reach:** a melee weapon with `range` above 1 hits targets up to that many tiles away in a straight cardinal line, with line of sight.
- **Two-handed grip:** wielding one returns the `secondary` item to the inventory, and equipping a secondary item lowers a two-handed weapon (`slotsFreedFor` in `gear/equipment.ts`).
- **Client:** `combat.hit` carries the attacker's `weapon`. `models/body/motions.ts` holds each motion's keyframes for `CharacterRig`, `state/attackTiming.ts` sets its duration, and `ProjectileLayer` draws each projectile kind with its own shape, flight speed, muzzle flash and impact.

On the client, `models/bestiary/` holds one `CreatureDesign` per `CreatureModel`, which is baked into the content cache, and `render/actors/creatureRig.ts` draws it from there. Every rig implements `EntityRig`, so the renderer can drive attack, hurt and death animations from `combat.hit` and `combat.death` messages. `hud/combatOverlay.ts` draws hit splats and overhead bars, and `hud/vitalsPanel.ts` draws your integrity and the target panel.

**Animation timing and effects (client only):**

- **Contact sync**
  - `state/attackTiming.ts` gives each motion a duration and a contact fraction, and every contact is a keyframe in `models/body/motions.ts`. Melee motions hold briefly at contact as hit-stop.
  - `WorldState.applyHit` sets `releaseAt` (when the swing or shot connects), `impactAt` (`releaseAt` plus projectile flight) and `hurtAt = impactAt`.
  - Health changes go through `VitalsSchedule` (`state/combatClock.ts`), so they apply at impact and in arrival order.
  - `GameRenderer` launches each projectile at `releaseAt`, from the posed rig's `muzzle()`. A creature's projectile takes its `accent` colour.
- **Deaths**
  - A death starts no earlier than the killing blow's impact (`deathStartsAt`).
  - A despawn that arrives mid-animation is held until the animation ends (`despawnAt`, `WorldState.settle`).
  - When the animation finishes, creatures shatter into debris coloured from their own model. Spirits dissolve into a column of accent motes, and contained creatures burst into cyan and gold sparks.
- **Rigs**
  - The character's upper body pivots at the hips, lunges move the whole rig, and feet stay planted.
  - Creature strikes wind up, pitch about a mid-height pivot, and are lifted so they never dip into the floor.
  - `client/test/characterRig.test.ts` and `client/test/attackTiming.test.ts` hold these rules, as well as contact poses, level guns and the foregrip.
- **Particles:** `render/particleLayer.ts` runs typed presets (`PARTICLE_PRESETS`). A preset is a list of emissions, each with a shape: `chunk` is a lit, tumbling shard, and the rest are sprites (`spark`, `soft`, `smoke`, `flare`, `wave`, `drop`).
  - **Sprites** are camera-facing quads in one draw call (`render/effects/spriteBatch.ts`), shared with `ProjectileLayer`. Glow adds light; smoke covers what is behind it and takes the colour of the lamps around it (`fieldGlowAt`).
  - **Floors:** chunks and sparks bounce on the ground they were thrown over (`ParticleLayer.groundAt`), so they work on raised ground and upper storeys.
  - **Flashes:** hits, muzzles and projectiles in flight light their surroundings through `SceneLook.updateLights`, at most `FLASH_LIGHT_LIMIT` of each at once.
  - **Standing effects** (`render/effects/ambientEffects.ts`): steam from street hatches and food stalls, embers and smoke from barrels, sparks from broken panels. `MODEL_PLUMES` maps an object model to what it gives off. Feet splash in the rain and scuff loose ground, and hazards smoulder.


  Presets are fired for:
  - melee sparks, misses and weapon-tip trails
  - per-kind projectile impacts
  - deaths and containment
  - resolved telegraphs and depleted nodes
  - entity cues
- **Cues:** the server broadcasts `world.entityCue` for level-ups, heals, finished studies and each gather or craft action (`EffectHost.cue`), so nearby players see them. A work cue plays a client-only chop that holsters ranged and psionic weapons.

### Scaling and fairness

- **Layers:** `World` keeps a list of `LevelInstance` layers per level. `spawn` places a player in the busiest layer that still has room under the level's `capacity` (default 50; tests can override it with `levelCapacity`). When every layer is full it creates a new one, and empty overflow layers are retired after about 60 seconds. Use `world.levelOf(player)`, `world.districtOf(player)` and `world.instances()`; never look a level up by id.
- **Single-way combat:** `CombatController` pairs a player and a creature with `engagedWith` for `ENGAGEMENT_TICKS` (about 3.6 seconds) after every swing.
  - Outside multi-combat areas, `engage` refuses a creature that is engaged with someone else, and a player who is under attack by a different creature.
  - Aggression skips players who are already engaged.
  - An area becomes multi-combat with `multiCombat: true` on its `AreaDefinition`. The rule is decided by the creature's position.
- **Credit:** a creature remembers every player who damaged it (`contributors`). When it dies, each contributor present gets the `defeated` quest event, kill XP (`defeatExperience`) and an independent loot roll. Shared quest targets like the Hollow Warden therefore never block a crowd.
- **Respawn:** `scaledRespawnTicks` shortens respawns by 15% per extra player in the layer, down to a floor of 35% of the base time.

### Ground items

Each `LevelInstance` holds a `groundItems` map. `GroundItemController` creates them for creature loot, the inventory "Drop" action, and overflow from a full inventory (`EffectHost.dropToGround`).

- **Private, then public:** an item starts owned and visible only to its owner. After `OWNER_PRIVACY_TICKS` (200 ticks, 60 s) it goes public and is announced to everyone in the layer. It is removed after `GROUND_LIFETIME_TICKS` (600 ticks, 3 min).
- **Messages:** `world.groundItemAdded` and `world.groundItemRemoved` are sent only to players allowed to see the item. `world.entered` includes the items visible to the arriving player.
- **Pickup:** a `groundItem` pending interaction walks the player onto the item's tile, then calls `pickup`. Anything that doesn't fit stays on the floor.
- **Client:** `render/items/groundItemLayer.ts` lays each item flat on the ground at a readable size, with a gold halo if it's yours and cyan if it's public.

### Gathering and crafting

- **Shared rules** live in `shared/src/crafting`:
  - `GatheringSource` and `gatherChance`;
  - `RecipeDefinition`, `craftingBlocker`, `craftOnce` and `STATION_INFO`;
  - `tierForLevel`, which maps a skill level to a world tier (1, 5, 8, 12, 16, 20, 25, 30 and 35 start tiers 1–9).
- **Content:** a resource node is a world object whose interaction carries `gather`. A station is a world object whose interaction runs the `openCrafting` effect. Recipes live in `content/catalog/items.ts`, keyed `station:output`.
- **Server:**
  - `GatheringController` and `CraftingController` drive a repeating `player.activity` on the tick.
  - Walking, interacting, teleporting or leaving cancels it.
  - Node charges and depletion are per `LevelInstance` layer, broadcast near the node as `world.objectDepleted` and included in `world.entered` and `world.chunksEntered`.
  - The server re-validates the open station, skill level and materials on every craft.
- **Quests** use `gather` and `craft` objectives. The matching `gathered` and `crafted` events carry counts.
- **Client:** every station opens on **For you** (`state/patterns.ts`): what an active quest wants, what you can make now, the best you are short of materials for, and the next unlock. It leans towards the style you fight in. The other tabs and the search hold the rest.
- **Integrity:** `findCraftingIssues` (`content/craftingIntegrity.ts`) enforces the crafting rule. Every equipment and consumable item needs a recipe at the right station, at or above the item's equip requirement. Every ingredient must trace back to a node or creature drop placed in some district. Items marked `unique` (`content/catalog/uniques.ts`) are the exception: they must have no recipe and must be a rare (chance below 1) drop from a placed creature at or above their equip requirement.

### Trams and the world map

The tram network is content: **stations** (a district, the area that counts as the platform, and an arrival tile) and **lines** (ordered station lists). The city has three stations, the Spill, Central and Floodline, joined by the Night Express (`content/meridian/transit.ts`). `buildTramNetwork` (`content/tramNetwork.ts`) resolves each station onto its level as `GAME_CONTENT.tram`. The pure rules live in `shared/src/world/tram.ts`.

- **Discovery:** entering a station's area sets the flag `tram:<stationId>`, and so does the `discoverStation` effect. A station with `alwaysKnown: true` (Central and Floodline) is known to everyone. `SelfState.discoveredStations` lists them for the client.
- **Stations:** every station has exactly one tram car, parked on `track` tiles (`T`, not walkable). The track runs on through the platform room and out of it at both ends, and the car is reached from a platform beside it. The car's pieces run the `openTramMap` effect, which sends `tram.mapOpened` for the station the player is standing in. `tram-stop` pylons are scenery.
- **Riding:** `tram.board { destinationStationId }` is refused unless the player stands in a station area and has found the destination. The destination must be on one of the lines through the origin (`linesThrough`), since a station's single car serves only those lines. Rides never change lines, so `tramStops` counts hops along the shared line. `TramController` then runs a `player.activity`:
  - **Boarding** lasts `TRAM_BOARDING_TICKS`. Walking, interacting, teleporting or taking damage cancels it.
  - **Riding** lasts `tramRideTicks(stops)`: at least 3 seconds, plus 2 ticks per stop beyond that. The rider stays put, every intent except chat is ignored, and creatures drop and ignore them. The client shows the in-car view between `tram.departed` and `tram.arrived`.
  - **Arrival** teleports the rider to the destination platform. A rider who disconnects mid-ride is saved at the destination.
- **World map** (`hud/worldMap.ts`, the M key or the minimap's Map button): a full-screen map that pans (drag), zooms (wheel, pinch or the buttons) and recentres on you, with a dropdown for the street and the underground sites. It draws each level from its assembled layout with place names, tram lines and stations, and the player. Districts holding the tracked quest's objectives (`objectiveDistricts`) are outlined. A tram stop opens the same map in transit mode, with a destinations sidebar (a bottom sheet on narrow screens) listing only the lines the platform's car serves, with a Ride button per reachable stop. Known stations are also tappable on the map. Names are laid out in `hud/mapLabels.ts` so that no two overlap: each place gets one, small places come first, and a name that finds no room waits until you zoom in. On a small screen the map opens around you rather than on the whole city.
  - **What shows:** `hud/mapMarkers.ts` decides. The city street opens on stations, services and shops with a keeper, one marker for each kind within 10 tiles. Stairs, gathering, and machines and stalls wait behind the **Show on map** switches, which the map remembers until you leave the game. Upstairs and underground, where the stairs are the only way out, they show from the start.
  - **What is named:** until you zoom in, the street names only its stations, its open ground, the buildings with a service and the ones your objective is in (`namedAtAGlance`).
  - **Walks:** a tapped place becomes a walk (`state/facilityRoute.ts`) that holds across stairs and lifts: on another floor it leads to the way that goes there.
- **Integrity:** `findTramIssues` checks that each station resolves to a placed district and area, has a walkable platform inside that area, exactly one tram car on track that runs out of the platform at both ends with a platform beside it, and is on a line. It also checks that lines only list known stations and that every tram stop sits inside a station area.

### Multi-tile assemblies

Anything bigger than one tile, such as a tram car or a bridge, is an **assembly** (`shared/src/world/assemblies.ts`; the tram car is in `content/catalog/transit.ts`). It is a grid of single-tile pieces, and each piece is an ordinary world object with its own model, built so its edges meet its neighbours exactly.

- **Definition:** `pieces` maps one character to `{ objectId, turns }`, and `layout` draws the grid in rows like a district map, with a space for an empty cell. `turns` rotates a piece by quarter turns, so one model covers both sides of a symmetric object (the far side of a tram car is the near side turned twice). Pieces that are mirror images, like the two noses of a tram car, need two models.
- **Stretching:** `stretchRow` names a row that repeats `span` times when placed, so one bridge or catwalk definition fits any gap.
- **Placement:** a district lists `assemblies: [{ instanceId, assemblyId, position, facing, span }]`. `position` is the top-left tile of the placed (rotated) footprint. `resolveLevel` expands each one into object placements with instance ids `<instanceId>/<column>,<row>`, so the server, the client and the integrity checks only ever see single-tile objects.
- **Decks:** a world object with `deck: true` makes its tile walkable even over a gap (void or coolant). Bridges and catwalks are built from decks. Every walkability grid comes from `createObjectWalkabilityGrid`, which applies blocking objects and decks together.
- **Floor scatter:** `render/world/floorScatter.ts` sprinkles pebbles, grit, flakes, bolts, leaves and tufts over floor tiles per chunk, seeded by tile so it never changes, to break up flat textures. Tiles holding an object are left clear. Scatter dithers out between 26 and 38 tiles from the camera, where each piece would shrink to a twinkling pixel. Beside another cover, a tile spills some of its neighbour's pieces towards it, and pieces follow the ground's slope.
- **Litter:** floor clutter is ordinary objects with `blocksMovement: false` and no interactions. Objects without interactions are never picked, so clicks fall through to the tile underneath. The `cable-run` assembly stretches litter across several tiles.
- **Integrity:** `findAssemblyIssues` checks that each layout is rectangular, uses only known pieces and objects, and has a valid stretch row, and that every placement names a known assembly with a sensible span. Expanded pieces count towards the "two objects share a tile" check.

### Personal storage

`shared/src/gear/storage.ts` holds the pure `deposit`, `depositAll` and `withdraw` rules. `CharacterRecord.storage` is a list of stacks. Everything stacks there, up to `STORAGE_CAPACITY` (200) different items, and quest items are refused. A world object with the `openStorage` effect opens a session (`player.storageOpen`). Walking, interacting or teleporting closes it. The server ignores storage messages unless a session is open.

### Gear on the character model

`lowpoly/wardrobe.ts` dresses a character. `attireFor(appearance, gear)` returns one merged body model and the held weapon.

- `EQUIPMENT_SHAPES` in `shared/src/gear/slots.ts` lists the shapes each slot accepts. `findContentIssues` rejects an item whose icon is not one of its slot's shapes.
- An item is drawn by the first of these that fits: its weapon kind, its own entry in `ONE_OFFS`, or its motif and slot in `GEAR_PIECES`. `client/test/wardrobe.test.ts` fails when a wearable item would not show.
- `UNIFORM_ISSUE` gives each uniform its garments and colours. A worn item replaces the garment in its slot and hides the body kits it covers.
- There is one body frame per physique (`models/body/frame.ts`). Body type and height scale the whole figure.
- **Forms:** ladder gear carries `GearVisual.form`, one per material tier (`GEAR_FORMS`: scrap, ferro, plasteel, duralloy, sinter, vaultGlass). Uniques leave `form` out and keep their base shape. Every ladder piece also carries its tier's glow as `emissive`, which lights visors, cores and emitters.
  - Worn and held pieces recolour one low-poly model per line and slot, and `wardrobe.test.ts` requires every tier of a piece to have its own colours.
  - Icons are pictures of the same models, so a piece looks alike on the ground, on the body and in the pack. `items.test.ts` requires every tier to have its own colours there too.
- **Back line:** every armour line has a craftable back piece per tier: a bulwark Barrier (`shield`, a generator throwing a hard-light lattice), a skirmisher Pack and a warden Cloak (`cape`).
- **Cuts:** `GearVisual.cut` marks a second armour set within a line (`GEAR_CUTS`): Breacher for bulwark and Sharpshooter for skirmisher. A cut keeps about 60% of its line's defence and puts Power or Accuracy on every piece (at Scrap, only on the head, torso and hands). The standard bulwark and skirmisher pieces have a thin Cognitive Ward lining (`LINING`) and the cuts do not, which is what a cut gives up against psionic creatures. It has its own models (`breacher.ts`, `sharpshooter.ts`) and counts as its line everywhere else. `gearSubLineOf` names it for tooltips and the fabricator's filters.
- **Off-hand, eyes and implants:** each tier has a Buckler (bulwark) and a Spotter Drone (skirmisher) for the secondary slot, so they only go with a one-handed weapon. Respirators, visors and implants come at levels 10, 30 and 50. All of it is in `content/catalog/specialistGear.ts`. Utility stays unique-only.
- **Look:** gear is near-future military and street tech, not medieval. Helmets are sealed with visors, the bulwark torso is a segmented carapace with a power spine, the warden head is a hood with a neural crown, scrap gear is bound with grey tape, and melee weapons have no crossguards.

### Economy

`shared/src/economy/shop.ts` holds the pure buy and sell rules (`purchase`, `sale`, `sellPrice`). Shops are content (`content/meridian/shops.ts`), and an NPC gets a "Trade" action through `shopId`. Dialogue can open a shop with the `openShop` effect. `ShopController` holds one session per player, checks that the keeper is still close by, and closes the session when the player walks or teleports.

### Market

The Exchange is a player order book. The pure rules live in `shared/src/economy/market.ts`, and `MarketController` (`server/src/gameplay/marketController.ts`) holds the live book.

- **Access:** the `openMarket` effect opens a session, like storage. Only the `exchange-desk` and `exchange-post` objects run it, and `findArrivalIssues` (`content/arrivalIntegrity.ts`) refuses one placed outside the centre’s district or out in the street, so that traders meet on one floor. Walking, interacting or teleporting closes it.
- **Tradable items:** anything that is not a quest item, currency or a mastery mantle, which has to be earned. Players may post any whole price from 1.
- **Escrow:** placing an order takes its escrow from the inventory straight away: the items for a sell order, `price × quantity` scrip for a buy order. Each character holds at most `MARKET_ORDER_LIMIT` (10) orders, and one counts until it is collected.
- **Matching:** `matchOrder` runs when an order is placed. A buy fills from the cheapest sell orders at or below its price, and a sell fills from the highest buy orders at or above its price; ties go to the older order. Trades happen at the resting order's price, so a buyer who bid high gets the difference back. `traded` on the order adds up the scrip that really changed hands. A player's own orders never match each other.
- **Collection:** proceeds wait on the order (`uncollectedItems`, `uncollectedScrip`) until the owner collects them at the exchange, so offline traders and full packs lose nothing. Cancelling returns the unfilled escrow the same way. An order disappears once it is closed and fully collected.
- **Guide prices** (`shared/src/economy/guidePrice.ts`): an item's guide starts at its `value` and follows what people pay. Each day's trades are kept with it, and at midnight UTC it moves toward the middle price (half of what was traded went for that or less), by at most `GUIDE_STEP`, a tenth. A day without trades changes nothing. The price is kept to two decimals and shown whole, so cheap things move too. Trades between two operatives on one account do not count (`MarketStore.sharesAccount`). Guides settle when somebody opens the exchange or trades, not on a timer. `market.opened` sends the ones that differ from the item's `value`, with the change since yesterday. They live in the `guide_prices` table, and shops ignore them.
- **Quotes:** `market.state` carries the best prices and volumes of everybody else's orders (`marketQuotes`), so nothing a player sees on sale is their own.
- **Client:** `hud/marketWindow.ts` is one panel that keeps its size whatever it shows. It opens on the player's own orders, with Buy and Sell above them. Buy searches every item that can be traded, whether or not anybody is selling it, and Sell searches the pack; clicking something in the pack goes straight to selling it (`InventoryMode`). Picking an item opens the order, which starts at the guide price ("going rate" on screen). `hud/itemFinder.ts` builds its rows once and draws a picture only when its row scrolls into view, because the first picture of an item has to be rendered. `state/marketOrders.ts` holds the rules: what the search finds, typed amounts such as `1.5k`, what is wrong with an order and what it says about itself.
- **Persistence:** orders live in the `breakwater_orders` table (`persistence/marketRepository.ts`) and are loaded at boot. The trader's character is saved after every market action, so escrow and the order book never disagree after a crash.

### Social: parties, contacts and chat channels

`SocialController` (`server/src/gameplay/socialController.ts`) owns chat, parties and contacts. Pure rules live in `shared/src/social`.

- **Chat:** `chat.say` takes a `channel` (`local` near the speaker, `party`, or `site` to everyone online, limited to one message every five seconds). `chat.whisper` resolves the recipient by name among online players and, failing that, tries longer prefixes of `to + text` so unquoted multi-word names work. The client parses slash commands with `parseChatInput` (`/p`, `/s`, `/w`, `/r`, `/invite`, `/friend`, `/leave`, `/help`).
- **Parties:** held in memory, up to `PARTY_SIZE_LIMIT` (5). The leader invites by name, invites expire after `PARTY_INVITE_TICKS`, and a party disbands below two members. Leaving the world leaves the party. Members get `party.state` (name, combat level, district and integrity) whenever it changes.
- **Shared credit:** when a creature dies, `CombatController.creditPartyMates` raises a `defeated` event for every party mate of a credited player who is on the same layer with the kill inside their interest set. They get quest credit, not XP or loot.
- **Layers:** `World.spawn` prefers the layer holding the most of a player's party mates, so a party moving between levels lands together.
- **Contacts:** `CharacterRecord.friends` persists a list of `{ characterId, name }`, found by name online or through `CharacterStore.findByName`. `friends.state` reports who is online and in which district, refreshed on login, logout and every 20 ticks when it changes.

### Item sprites

`itemModel` (`lowpoly/items.ts`) gives every item a low-poly model. Gear uses the model people wear (`wornModelOf` in `lowpoly/wardrobe.ts`), and everything else has a shape per `ItemIconShape` in `models/items.ts`, tinted with the item's two `iconColors`. `render/items/itemSprites.ts` photographs each model once, in an offscreen WebGL context, into a cached data URL. That URL becomes the inventory, loadout, shop and creator icon.

### Dialogue

A `DialogueDefinition` has ordered `entries`. The first entry whose conditions pass picks the start node, which lets one NPC react to quest state. Nodes can apply effects on entry. Options can be gated by conditions and can apply effects. Text supports the `{name}`, `{subject}`, `{object}` and `{possessive}` templates. The `talkedTo` quest event fires **after** the entry is chosen, so the dialogue for the current step is the one shown.

### Persistence

`node:sqlite` stores accounts, sessions and characters. A character is one JSON `record` column holding a full `CharacterRecord`. Schema changes are appended to `MIGRATIONS` in `persistence/database.ts`, which tracks the version with `PRAGMA user_version`. Online characters autosave every 60 seconds and save on disconnect.

To move to Postgres, re-implement the three repository classes. Nothing else touches SQL.

### Developer sandbox

`Sandbox` (`server/src/sandbox/sandbox.ts`) is a second `Gameplay` in the same process, so it has its own world, order book, parties, chat and ground items. It shares only the immutable content with the live one.

- **Access:** `DeveloperAccess` reads usernames from `developers.txt` beside the database, afresh for every check, so an edit applies at once. With no file, nobody has access. `MessageRouter` checks the account on every `sandbox.*` message, and ignores spawning and editing outside the sandbox. A developer taken off the list is returned to the live world on their next command. The client learns that it may offer the tools from `developer` on `auth.accepted`, which grants nothing by itself.
- **Characters:** `sandbox.enter` takes the operative out of the live world, which saves them, then puts a copy loaded from the database into the sandbox. Copies live in memory for the life of the process. `sandbox.leave` drops back to the saved character. Nothing in the sandbox holds a database handle, so no save, autosave or trade can write to one.
- **Placing things:** `Spawner` adds people, creatures and objects to the sandbox's `LevelInstance`, up to `SANDBOX_SPAWN_LIMIT`. Placed people stay put instead of walking their route, and creatures respawn like any other. Placing an object rebuilds the level's walkability.
- **State:** `sandbox.state` lists everything placed. `WorldState` adds the objects to its walkability, and `LevelScene.showPlaced` draws them in a `ChunkView` of their own.
- **Safe areas are off** (`safeAreas: false`), because most of the street level is safe and creatures cannot stand there otherwise.
- **Failures:** the sandbox ticks after the live world, and an error in its tick is logged rather than thrown.
- **Client:** the panel is in `client/src/dev`. The game screen imports it only for developers, so nobody else downloads it.

Skills are the only stats to edit, as everything else derives from them and from gear.

### Client rendering (Three.js, low-poly)

Everything in the world is built procedurally; there are no model or texture assets. The models, walls, roofs and ground are low-poly (see [Low-poly models and the content cache](#low-poly-models-and-the-content-cache)). One world unit is one tile. Tile `(x, y)` maps to world `(x, 0, y)`.

- **Materials** (`surface/materials.ts`, `surface/fieldLights.ts`, `surface/hdSurface.ts`) come in three kinds: `solid` (lit), `emissive` (unlit, so it feeds bloom) and `glass` (transparent). Emissive gain rises with a colour's chroma, so saturated neon reaches bloom with a coloured halo while white screens stay modest. A glowing face can carry a **neon beat** (`lowpoly/neonBeat.ts`), six spare bits of its flags that say how the tube behaves: hum, stutter, chase or take turns with another picture. Meshing writes it to the `neon` attribute, stamping adds a seed so that a whole sign keeps one time, and `surface/neon.ts` works out the brightness in the vertex shader. `neonLevel` is the same sum in TypeScript, for the lamps that light the street, and a test holds the two together. Lit materials take field lights, ground fog and rain. In rain, open ground darkens and gathers **puddles** (`surface/puddles.ts`): one tiling texture, stamped once in TypeScript, holds the distance to the nearest puddle's edge (`surface/puddleStamps.ts`, in a worker of its own, so the ground is dry until it arrives), so puddles run from a hand's width to several tiles with dry stretches between them. A second, slower reading of it makes whole areas wetter or drier, so the tiling does not show. How much a floor holds depends on its kind (`holdsWater`: asphalt most, grates none), water also gathers in the gutter along a kerb, and drizzle leaves smaller puddles than rain. Puddles lie dark and level, mirror the sky and stretch every field light into a long streak toward the viewer; the wet ground between them only darkens and keeps a faint streak. `puddleLevelAt` is the same sum in TypeScript, so a raindrop knows where it lands (`SkyMask.landingAt`): it throws up droplets on hard ground and spreads a ring of its own size in a puddle or on open water. `surface/rainRings.ts` adds rings of many sizes and paces to the shaded surface itself. Falling rain catches the light of the lamps it passes. Open ground, its height, how much water it holds and its gutters come from the sky mask (`world/skyMask.ts`): walkable floor outside every building room, at the storey that really lies open to the sky. The mask reaches about 64 tiles, less than the view, so wetness fades out over its last 14 tiles.
- **`world/levelScene.ts`** streams the level in 32 × 32 tile chunks (`world/chunkView.ts`). A `ChunkView` is a queue of small build steps (`build(deadline)`), so no single frame builds a whole chunk:
  - **Order:** the chunks around the camera's chunk are built within a budget each frame, and join the scene only when finished. The budget is 5 ms, or 30 % of a slow frame up to 40 ms (`buildBudgetFor`), so a phone at 20 fps does not take three times as long to finish; a scene nobody can see yet gets the full 40 ms. While the camera moves, `stream` keeps an eased heading, also queues the chunks one further out that lie ahead of it (`PREFETCH_RADIUS`), and ranks every chunk by distance less how far ahead it lies, so the ground in front is built first.
  - **Workers:** in the game the heavy part of a chunk (`planChunkStructure` in `world/chunkStructure.ts`: floor, walls, roofs and the storeys above) runs in a pool of up to three module workers (`world/chunkMesher.ts`, `world/chunkWorker.ts`), started with the app so they have booted by the time a character is picked (`onceCacheOpen` hands them the cache when it arrives); a constrained device has two. Each worker resolves the level from `GAME_CONTENT` by id and posts back typed arrays, wall bands already merged. Every queued chunk asks for its structure at once; the worker with the least to do takes the most urgent request by the scene's live ranking, and a disposed chunk cancels its request. Each worker is handed up to four jobs ahead (`JOBS_AHEAD`), because one job at a time left it idle whenever the page was busy linking a shader. A second job for each chunk (`requestObjects`, `world/chunkObjects.ts`) does the same for its objects: the worker builds their models (keeping the last 160 it used, `MeshShelf`), merges decor per band and builds the floor scatter, and sends geometry only for the models that stand alone and that the client does not hold yet (`ObjectLibrary.held`). For every model it sends the facts the client places it by (`ObjectFacts`: height, footing, glow, moving parts). Each worker says when it has booted, and a job that then runs past 20 s fails, its worker is replaced and the jobs behind it are asked for again (after three such timeouts, a worker that never boots, or any worker error, the pool gives up). A failed job, the editor and tests build the same structure on the main thread in small steps.
  - **Memory budget** (`state/deviceBudget.ts`): a phone, a tablet (an iPad reports a Mac user agent with touch points) or a machine reporting 4 GB of memory or less is **constrained**, and so is any browser that [interprets its script](#browsers-without-a-jit). It builds the 5 × 5 chunks around the camera with no prefetch ahead, where a desktop builds 7 × 7, and keeps at most 28 chunks (`StreamReach.keep`). One that reports 4 GB or less, or has no workers, builds only 3 × 3 and keeps 12 (`streamReachFor`). Past the limit, the chunks outside the build reach that `priorityOf` wants least are dropped first. It also defaults to the Medium graphics preset (`defaultSettingsFor`). Its chunks **release their vertex arrays once uploaded** (`world/releasedArrays.ts`), so nothing may read a chunk mesh's vertices back. When a lost WebGL context is restored, `GameRenderer` drops every chunk (`LevelScene.rebuildAfterContextRestored`) and they rebuild behind placeholders.
  - **Placeholders:** every chunk queued to build that is not built yet stands in as a cheap placeholder (`world/chunkPlaceholder.ts`): one quad per tile at its floor height in that tile kind's colour, and flat building faces with their windows and roofline neon where the built wall will have them (`world/standInFacade.ts`). A placeholder takes a few milliseconds, so the walker never sees a void. The same stand-ins fill every chunk past the build reach out to where the haze closes (`StreamReach.standIn`), nearest first and within the frame's budget, and are kept while in range so walking back and forth does not rebuild them. A hidden scene builds none until its near chunks are done.
  - **Ground** (`world/groundMesh.ts`) is one low-poly mesh per chunk. Hard floors are quads that share a texture from the cache (`TEXTURE` in `lowpoly/textureIds.ts`), picked with their tint in `groundLooks.ts`, or in the city from the painted zone in `cityGround.ts`. Natural ground is a lattice of three by three points a tile whose vertices carry four texture weights, so cover kinds blend by the height of their textures instead of meeting at a line. `surfaceSheet.ts` collects vertices and faces and knows how to lay lines, rings, stains and rectangles on a sloping floor; `groundMarks.ts` uses it for decals, door aprons and thresholds, cracks, puddles and manholes, `groundLetters.ts` for painted lettering and `trackMesh.ts` for rails. Loose litter (`floorScatter.ts`) is a second mesh of small pieces and reeds.
  - **Heights:** a tile stands `STEP_HEIGHT` (half a tile) up per height step. Everything that stands on the ground adds `groundAt` (`world/ground.ts`), characters ease towards it, and clicks walk the height field with `rayGround`. Natural ground leans towards walkable neighbours one step away, and the mesh and `groundAt` share one lattice, so characters, props and litter stand on the drawn ground.
  - **Stamps:** walls, doors, glass, edges and roofs are laid from small low-poly pieces. A stamp (`world/stamps.ts`) is a piece of the content cache, meshed once and named in `lowpoly/wallSet.ts`; `world/wallChoice.ts` decides which pieces dress a wall. `BatchSheet.stamp` copies it into a chunk's batch with a turn, an offset and a tone.
  - **Walls** (`world/buildingWalls.ts`) choose a face for each side of a wall tile by what it looks onto (`exposureAt`): the street finish of its material toward the open air, and a room finish toward a room. Rooms come from an interior mask (`interiorMaskOf`): floor enclosed by building walls, glass and doors, where a track's mouth through a wall seals too. So a concrete pad outside a building is outdoors.
  - **Windows** are holes in both faces of a wall at the same place (`windowAt`), with a translucent pane between them from the window kit (`models/walls/glazing.ts`), so what you see through one is really there. Panes (`PANE` in `surface/fieldLights.ts`) catch the lamps around them, reflect more at a grazing angle and carry a faint diagonal sheen, kept low enough that the room behind keeps its colour. `useThrough` (`world/roomUse.ts`) asks what the room behind it is for, from the room's themes and who stands in it: a room that trades gets a shopfront on its door side, and every other window comes from the plain kit for homes or workplaces. `glass` tiles are screens with posts and a header (`world/glassWalls.ts`).
  - **Doorways** (`world/doorways.ts`, `doorFrames.ts`) take their style from the wall they are cut through. `doorwayAt` reads the run, depth and jambs off the layout, so a wide doorway has one threshold and one header and turns with its wall.
  - **Edges** (`world/edgePieces.ts`): `fence` and `barrier` tiles are street fencing and blast blocks at ground level. On a storey or a drop they are a glass railing and a parapet, drawn only along the sides that fall away.
  - **Roofs** (`world/roofs.ts`, `roofMesh.ts`) are a view layer: rooms stay the gameplay truth. A building is a room of the interior mask with the walls, glass, doors and track mouths around it, joined across shared walls (`roofPlanOf`, cached per layout). A roof is a deck, a parapet and the plant that suits the wall material. The plant keeps clear of a sign that stands on the roof (`underSign`).
  - **Signs** (`world/signs.ts`): an area's `sign` names what hangs on the building round it, and `signOf` finds the building's front from its street door. The models are in `models/signs/`, one file for each district, as `Stroke`s of neon tube (`models/kit/neon.ts`) on the frames and boards of `models/signs/kit.ts`. They are drawn from the middle of the front at street level with +z toward the street, and split by the storey each part hangs on. Each part is a piece of its own in the roof or shell batch of that storey, so it goes when its storey lifts off, and is put away alone when only the sign hides the player. `lowpoly/signSet.ts` holds which storeys a sign uses and the lamps that light it, with the beat each lamp keeps. `behindSign` keeps wall fittings from poking through.
  - **Cutaway:** walls are merged in eight-row bands into a `FadeBatch` (`world/fadeBatch.ts`). Chunks that the line from the camera to the player cannot reach are skipped (`GroundArea`), and nothing is worked out again while the camera stands still. To fade a wall between the camera and the player, the batch drops that tile's triangles from its index buffer and shows the tile alone with the faded materials. The roof of the building the player stands in is hidden, and any roof that crosses the line from the camera to the player fades. A faded piece keeps a small margin (`FADE_LINGER`) before it returns, so it never flickers at the boundary. The `hideRoofs` setting takes off every roof and every storey above the player (`showRoofs`, `showStoreysAbove`).
  - **Shadow blocks** (`world/shadowBlocks.ts`): walls, roofs and upper floors do not cast shadows with their detailed meshes. `layWall`, `layGlass`, `layDoorway`, `layEdge`, `layRoof` and `layShell` each add plain blocks to the batch, which only the shadow pass draws (`showShadowBlocks`). The block of a windowed wall leaves the window open, and one over storefront glass covers only the header. A block follows its piece when that fades or hides.
  - **Storeys above and below** (`world/storeyShells.ts`, `storeyCut.ts`): the street's chunks also draw the outside of every storey over them as shells, with the floors, walls, windows and climbs of that storey. The player's own storey is a `LevelScene` of its own, while the street's scene stays alive under it. `StoreyCut` lifts away the shells above the player, and those that stand between the camera and the player.
  - It mounts **wall lights** automatically (`world/wallLights.ts`): every area gets one on a plain wall beside free indoor floor roughly every five tiles, away from doors, and each authored zone light snaps to the nearest such wall within a few tiles (an unsnapped one stays as an invisible fill at head height). In a district whose `ambience.fixtures` is `'failing'` they burn warmer, dimmer and some flicker. Lit windows spill a little light onto the outdoor tile in front of them, and lit runs of roofline neon cast a pool of their own colour at the foot of their wall, at least six tiles apart.
  - **Shader warm-up.** The lit shaders run to 100 KB and take up to 800 ms each to link, so `world/shaderWarmup.ts` starts compiling every world material as soon as the operative screens open. Nothing draws with them until they have all linked (`SceneLook.shadersReady`), because drawing with an unlinked program freezes the page. The game waits at most 4 s for them. A material added to the world belongs in the warm-up.
  - **Water** (`world/liquidSurface.ts`) draws in one pass (`forceSinglePass`) and shares one program between palettes. It is a quad per tile whose corners carry their distance from the shore, so it runs from a clear, lighter shallow band to a darker, more opaque middle. The shader breaks the surface into slowly tilting triangles, so it takes the light in facets like everything else, and the facets smooth out before they shrink below a pixel. Each pixel averages four samples of the facets, so their edges do not stair-step. Foam follows a wobbled shore distance rather than tile edges. `floodlineHarbour.ts` places the channel buoys, the cargo launches and the far bank (`lowpoly/harbour.ts`) past the city's quays.
  - Every object that glows **lights itself**: its glow colour, centre and size come from its lit faces (`propGlow` in `models/props/outline.ts`, stored with each look of the object), unless the definition sets its own `light`.
  - It places object models from a cache of eight variants per model. Everything in a chunk is static: its matrices are frozen when it is built (`freezeMatrices`) and its root is a `SettledGroup`, which three does not walk again. So whatever moves a part, a door, a ring or a depleted object calls `updateMatrix` and then `updateMatrixWorld(true)` on it, and whatever adds something to a finished chunk calls `stir`.
  - **Culling:** objects stand in cells of 8 × 8 tiles. `LevelScene.cull` hides every chunk and cell that is neither in view nor able to throw a shadow into it (`world/sight.ts`), before three looks at any mesh in it, and the moving parts of a hidden cell rest. A part's box allows for how far its motion can take it (`leewayOf` in `lowpoly/partMotion.ts`), so a new kind of move needs a line there. Props with no interactions, door, light or moving parts are **decor**: they are merged per eight-row band into one static mesh and are not in `LevelScene.objects`. Other objects keep their own group so they can be picked, animated, slid open or ringed as objectives.
- **Ambience** (`world/ambienceBlend.ts`): the renderer averages the darkness, tint and fog of every district or connector tile within 3 tiles of the camera focus, then eases toward it, so crossing a district boundary blends over about 6 tiles.
- **Sky** (`sky/`): a dome drawn first and at the far plane, behind everything (`skyDome.ts`), coloured from the blended ambience (`skyLook.ts`). The horizon lies between the fog and sky colours, lifted toward white by day and leaning to the district tint after dark; the zenith deepens toward blue by day and falls to near black at night, quickly enough that a dark district's horizon glows as a band of light pollution. A soft sun (or moon) glow lies along the key light, drifting clouds sit within about 15 degrees of the horizon, and the ring habitat's arch rises from the north and south horizons as a band about four and a half degrees across that fades into the horizon haze and widens only a little overhead (`ringHalfWidth`), so it never flares near the horizon; it is faint by day and nearly opaque, with city lights, after dark. A level with no sky gets only its fog colour. Sky colours are authored in display space and passed through the inverse of the ACES curve (`toneCurve.ts`), so the output pass shows them as authored instead of washing them toward white.
- **Enclosing rock** (`world/enclosingRock.ts`): a level with `depth` below 0 stands in rock, so its rooms never float over the fog. Every void tile, and 60 tiles past the plan on every side, is a column of dark rock in the district's tint whose top is the wall top, rising in terraces from 5 tiles out from the nearest room to about 28 units. Rock within a little over a tile of the line from the camera to the player is cut away near the player, and the camera keeps its clearance over the rock. Entering any level fades in from black once its near chunks are built (at most 1.5 s), so a lift ride does not pop.
- **Air** (`sky/air.ts`): one fog for every world material, measured from just in front of the camera's focus (`SceneLook.followFocus`), so zooming out never fogs the player. A near haze in the district's fog colour, thicker after dark and thinner by day, never covers more than 60 %; beyond it a second fade starts 40 tiles out and reaches the sky's horizon colour at 128 (`WINDOW_EDGE`). Stand-ins must reach that far, and the open water farther still (`OPEN_WATER_REACH`). Both colours go through the same inverse tone curve as the sky, so the street meets the horizon exactly. Lit faces take a third of the haze, so windows and signs still read at a distance. `fogAt` mirrors the shader for tests.
- **Phones draw less for the same picture** (`isConstrained` in `sceneLook.ts`): the shadow map is redrawn every other frame, because its cost does not shrink with the screen, and Auto antialiasing leaves out multisampling above a pixel ratio of 1.25, where the edge smoothing in the finishing pass is enough. The prop pool only moves the shadow camera on frames that redraw the map, so the map and its matrix stay in step. **Sharp** resolution also follows the frame rate there (`resolutionPace.ts`): after two slow seconds it draws fewer pixels, never below Balanced, and climbs back after a steady spell. A cut that does not make frames faster is undone, since the pixels were not what held the phone back.
- **Ground mist** (`fieldFogDensity` in `surface/fieldLights.ts`, `fogDensityAt` in `gpu/noise.ts`): every lit pixel below 3 units marches 8 steps toward the eye through drifting noise. The noise is read from a small tiling volume (`surface/noiseVolume.ts`). Computing it in the shader instead took half of the frame at phone resolutions.
- **Minimap** (`hud/minimap.ts`) and **world map** (`hud/worldMap.ts`): both paint the level's tiles through `hud/tilePainter.ts`. The minimap redraws only a window around the player at 7 pixels per tile after about 24 tiles of travel. On a storey, both show that storey over the dimmed street. The world map lists the street-level and underground maps, and shows the player's own storey when they are upstairs.
- **`render/actors/`** draws characters and creatures from the low-poly models.
  - `characterRig.ts` is `CharacterRig`. It dresses a `CharacterAppearance` and its gear through `lowpoly/wardrobe.ts`. Looks are cached and counted, so NPCs that look the same share geometry.
  - `skinnedModel.ts` turns a model into skinned meshes. Sleeves, torso and collar are open shells that move with different joints, so `lineOpenEdges` (`lowpoly/seams.ts`) turns a short lip inward along every open edge, and a gap between them shows cloth instead of the background. Every vertex follows one joint, and one skeleton moves the body, weapon and tool meshes of a rig. A rig owns a bone texture, so call `dispose()` when it leaves the scene.
  - `performer.ts` picks and blends the motion. Its modes are idle, move, ready, attack, work, doing and death. `doing` plays the clip for an NPC's activity (`models/body/pastimes.ts`), and sweeping puts a broom in their hands. It crossfades on a change of mode, drives the stride by distance travelled so feet do not slide, and blends walking into running by speed. An attack on the move uses only the upper body. Hurt is a flinch on top, and the cape joint swings with speed.
  - `creatureRig.ts` is `CreatureRig`. It plays the record and clips the cache holds for a `CreatureModel`: the idle loop, with walking (by distance, so feet do not slide), striking, flinching and dying laid over it. All creatures of a model share their geometry. The design behind it (`models/bestiary/`) is a list of bones, a `build` that sculpts each bone's part and an `act` that poses them from one `Moment`: time, distance travelled, pace, strike, hurt and dying. `strike` runs from a small wind-up below zero to 1 at the shared contact time. Legs use `act.leg`, which solves the hip and knee so a planted foot stays on the ground while the body lunges, flinches or sinks. `height`, `reach`, `accent`, `spirit` and `muzzle` tell the renderer how tall it is, how far its limbs swing (for culling), how it glows, whether it fades to motes and where its shots start.
  - Every rig plays its own death, so `GameRenderer` never tips a body over.
  - **The crowd** costs little when it is not looked at. `GameRenderer` takes people outside the view out of the scene, builds at most six new passers-by a frame, and poses and shadows distant ones less (`crowdDetail.ts`). A constrained device draws passers-by only within 20 tiles. Clicks go through passers-by to whatever is behind them; they are in the right-click menu, and are left off the minimap.
- **`gameRenderer.ts`** handles:
  - renderer setup: ACES tone mapping, soft shadows from a key light that follows the focus from the south-south-west (so the two wall faces the default camera sees read differently), and a hemisphere fill;
  - local lights, reassigned to the nearest 96 sources every quarter second (`lightAssignment.ts`) and shaded as omnidirectional **field lights** inside the lit materials (`surface/fieldLights.ts`), with no shadow maps. Field lights are binned into a 64 × 64 grid of 2-tile cells around the focus, holding up to 16 lights per cell they can reach, so each fragment only shades the lights listed in its own cell. Lights beyond the 96 fade out at the edge;
  - an ambient floor: the hemisphere fill and key light dim with district `darkness` and under a dark sky, but never below a readable minimum that holds whatever the tint or sky colour, so dark districts keep their mood without hiding the floor. Darker districts carry more of their tint into the fill, and the key light leans toward the sky's hue;
  - **sound pixels** (`surface/soundPixels.ts`): one NaN or infinite pixel would spread through bloom and turn the whole frame black. Lit materials replace a broken result, the bright pass ignores one, and the HD and output passes heal it from its neighbours. The test looks at the bits, because GPU compilers may optimise a comparison with NaN away;
  - **sizing:** `SceneLook.resize` only records the size, and the next draw applies it, because resizing a canvas clears it and a frame without a draw would show black;
  - edge smoothing in the finishing pass whenever anti-aliasing is on, and shadows that fade out toward the edge of the shadow map;
  - edge smoothing in the finish pass (`EDGE_SPANS` in `framePipeline.ts`): it follows an edge up to 22 pixels each way to find where it steps, so shallow neon and roof lines come out straight;
  - bloom post-processing and a finishing grade that follow `darkness`: by day a gentle contrast curve, after dark a lift in the shadows, a lighter vignette and stronger, wider bloom;
  - a night look (`nightLookFor`): after dark the fill and key drop by about a quarter, so lamp and neon pools stand out from the ground around them, the ground mist dims to just above the ground's value and glows around lamps, and emissive cores bright enough to bloom turn white-hot before tone mapping while their bloom keeps its colour, so lamps and neon carry a dark district;
  - entity sync and interpolation;
  - quest markers and hover, self and click markers;
  - raycast picking: entities, then objects, then walls block, then the ground plane resolves to a tile.
- **HD mode** (the `hd` graphics setting) adds detail by algorithm, still with no assets. It comes with the Ultra preset (a profile saved on Ultra before HD existed turns it on, so it stays on Ultra), H toggles it in the game, and the editor preview has an HD button (`hd=1` in its URL). It has two halves:
  - **Materials** (`surface/hdSurface.ts`, patched into the lit ground materials by `fieldLights.ts`): each fragment takes a finish from its own colour. Bright, neutral colours (concrete, steel, paint) read as glossy, while saturated or dark ones stay matte. The finish sets a Blinn-Phong highlight from the key light and every field light, plus a Fresnel sheen of the sky. The highlight widens where the normal turns quickly from pixel to pixel, so bumpy surfaces do not sparkle as the camera moves. The world also takes a two-octave grain from its local position, which tilts the normal and shifts the albedo a little and fades out before it would shrink below a pixel. Characters take the finish without the grain. A texture's height tilts the normal too, measured over at least a texel and a half on each side and capped at a shallow slope, so a groove one texel wide reads as a soft bevel instead of a row of sparks; steep spots lose their gloss, and rainwater lies level across them. Open water (`world/liquidSurface.ts`) has a look of its own in each mode: without HD it is low-poly facets with a drawn shoreline, and with HD it takes real waves (`surface/waterWaves.ts`), murk that deepens away from the bank, thin foam and a Fresnel sky. Both live in one program. The switch is the `fieldHd` uniform, so toggling HD relinks no program and the shader warm-up still covers it.
  - **Post pass** (`hdPass.ts`, after the scene render and before bloom) works from the depth buffer:
    - ambient occlusion from a 16-sample spiral reaching about a tile, faded out from 45 to 140 tiles away and blurred with depth-aware weights;
    - lit ridges and shaded valleys at hard edges, measured at a step scaled to how many pixels an eighth of a tile covers, so they fade out when zoomed far out (bright pixels such as lamps and neon skip both kinds of shading). An edge counts only where the surface really turns and keeps turning (`edgeLift`), so facets of round things, markings laid on a floor and hairline joints between wall pieces draw no line. Characters and creatures write `ACTOR_MASK` into the alpha of the scene target and are skipped, because their shading is smooth while their depth is faceted;
    - reflections on flat floors: the reflected ray is marched across the screen (perspective-correct, at most 360 pixels, or 620 from open water), reaching 1.5 tiles on dry, matte ground, up to 8 in puddles and on polished floors, and 26 on open water. On open water the long waves bend the ray, and the short waves and rain rings shift where the finished reflection is read, so it breaks up the way the surface does; rings shift it in puddles too. Rays are traced at half resolution and smeared in two passes before they are blended in, so a reflection melts into the ground and has no cut-out edges. It fades at the screen edge and toward the end of its reach.
  - **Reflectivity mask:** each ground fragment writes how much it mirrors into the alpha of the scene target (as `1 - alpha`), less the fog and mist in front of it. It writes the mask only inside `SceneLook.render` (`fieldMirrorMask`), because the portrait studio, item sprites and editor thumbnails share these materials and draw to transparent canvases. Water is transparent, so a second draw of its surface (`liquidMirrorMaterial`) writes only alpha and depth: a negative alpha marks open water, and the depth is that of the surface instead of the bed.
  - The composer's two render targets carry depth textures only while HD is on, so with HD off the pass costs nothing.
- **Two renderers.** `SceneLook` decides how the scene is lit and hands the drawing to a `FramePipeline` (`render/framePipeline.ts`). `gpu/gpuFrame.ts` draws with three's `WebGPURenderer` and is the default. `webglFrame.ts` draws the same frame with WebGL. `gpu/backend.ts` picks one before anything is drawn (`backendFor` in `gpu/choice.ts`) and loads the WebGPU code only if it is needed. WebGL takes over when the browser has no WebGPU, when the GPU lacks `indirect-first-instance` (the prop pool needs it, and without the pool WebGPU is slower), when WebGPU runs in software or does not start, and on constrained devices, where the WebGPU renderer keeps about twice the array memory. If the GPU device is lost while playing, the page reopens with `?renderer=webgl` (`gpu/deviceLoss.ts`). On the game or `/editor.html`, `?renderer=webgl` and `?renderer=webgpu` ask for one, and `?renderer=webgpu-gl2` runs the node materials through three's WebGL2 backend.
  - **Specs:** `WebGPURenderer` ignores `onBeforeCompile` and `ShaderMaterial`. Every material that uses either also records what it does as plain data (`gpu/materialSpecs.ts`), and `gpu/materialLibrary.ts` turns that into a TSL node material. A material without a spec falls back to three's standard version of it, so `renderBackend.test.ts` checks that ours have one.
  - **Change both:** the GLSL and the nodes share their constants but not their code. A change to a shader's logic has to be made in `render/gpu/` as well.
  - **Freshness:** three skips refreshing a mesh whose matrix, material properties and geometry have not changed. A value that changes each frame must be a `live…` uniform, in the group shared by a whole render, or belong to a material marked `alwaysFresh`.
  - **Prop pool** (`world/propPool.ts`, `gpu/gpuPropPool.ts`): with native WebGPU, world objects, floors, walls, roofs, fixtures and decor are not meshes in the scene. A chunk hands them to the pool, which keeps their geometry in one set of buffers per layer and draws each layer as one mesh with indirect draws. Compute shaders play the part motions (`gpu/propMotion.ts`, the same moves as `lowpoly/partMotion.ts`) and cull every piece against the camera and the shadow frustum. A depth pass comes first, so hidden surfaces never run the full shader. The buffers live only on the GPU and grow there (`gpu/gpuColumns.ts`), and new chunks arrive through mapped staging buffers, because large `writeBuffer` calls stall the page while the player walks. Object groups stay as pick proxies: moving one calls `LevelScene.moved`, and its state goes through `setState`. WebGL and the WebGL2 backend have no pool (`createPropPool` returns null) and draw meshes as before.
- **`cameraRig.ts`** is the orbit camera. Drag or middle-drag orbits, Q/E or the arrow keys rotate and tilt, the wheel zooms, and Home resets. It tilts from 10 to 82 degrees and pulls back from 3.5 to 30 tiles. It keeps its eye 1.2 above the ground under it and halfway to the player (`clearedEyeHeight`), rising at once and easing back down, so it never sinks into a slope. Its near plane grows with the zoom from 0.3 to 0.9 for depth precision.
- **`portraitStudio.ts`** is one shared offscreen renderer (`previewRenderer.ts`, or `gpu/gpuPreview.ts` under WebGPU) that draws every `AvatarPreview` (the Loadout tab) and every still `createHeadPortrait` (roster files, creator options) into its own canvas. Under WebGPU a live preview is drawn straight to its canvas (`drawOnto`), because copying a WebGPU canvas every frame is slow. It avoids exhausting browser WebGL contexts, and rests while none of its canvases is on screen. Head portraits wait for its shaders to link (`render/linking.ts`).
- **`render/stage/`** is the live backdrop of the roster and creator. `OperativeStage` draws the operative in the level they were left in, with the same `LevelScene`, `SceneLook` and weather as the game. `viewpointFor` picks a clear camera angle there, and `frameSubject` fits the operative to the space the panels leave free. `App` owns the one stage both screens share. On deployment the stage **hands over** (`handOver`) its canvas, `SceneLook` and built `LevelScene`s to `GameRenderer`, which adopts any scene that draws the level it is entering. The game therefore starts with its shaders linked and its chunks built and uploaded. Anything the stage adds to its own scene must be freed in `handOver`, since the WebGL context lives on.

To add a look:

- **New object:** add a `prop((b, moving, variant) => { … })` design to a file in `models/props/` and to that file's list, which `props/index.ts` registers by `WorldObjectModel`. Build it at its true size in tiles with its front facing south (+z). `moving(at, motion, build)` adds a part that the motions in `kit.ts` animate: `blink`, `spin`, `sway`, `drift`, `pump`, `rise`, `flicker` and more, with `onceUsed` and `unlessUsed` for parts that change once a player has used the object. A new kind of motion is a new move in `lowpoly/partMotion.ts`. Height, light and hover size are measured from the finished model. `props.test.ts` checks its footprint, its triangle budget and every motion. A building draws every door through `doorway` and every floor through `storeys` (`props/scale.ts`), which refuse anything a person would not fit, and is listed in `BUILDING_MODELS` so `playerScale.test.ts` measures it.
- **New building sign:** add its id to `BUILDING_SIGNS` in `shared/src/world/signs.ts`, its strokes and parts by storey to its district’s file in `models/signs/`, its storeys and lamps to `SIGN_FACTS`, and name it on a `BuildingPlan` in `scripts/meridian`. `buildingSigns.test.ts` checks its budget and that nobody walks into it, and `seeThrough.test.ts` checks its back.
- **New assembly piece:** the same, but ignore the variant and draw edges that continue across the tile border, so neighbouring pieces join without a seam.
- **New creature:** add a `CreatureModel` id, a `creature({ … })` design in `models/bestiary/` and its line in `bestiary/index.ts`. `stride` is the distance after which its walk repeats, and whatever turns with time has to come round in `IDLE_SECONDS`. `bestiary.test.ts` checks its budget, its footing through every motion, that each motion moves it, and that an accent glow shows from above.
- **New gear model:** build it in its line's file under `models/body/` and add a `GearPiece` to `armour.ts`, or add a one-off to `keepsakes.ts` and name it in `ONE_OFFS` in `wardrobe.ts`.

The HUD is plain DOM (`ui/dom.ts` → `h()`), with one class or factory per widget in `hud/`. `hud/interactionBubble.ts` is the cursor-following hover bubble: primary action, NPC title, objective tag, and left/right-click hints. `hud/speechLayer.ts` projects overhead chat into screen space. `hud/nameTags.ts` names every other player overhead, party mates in the party colour, and `GameRenderer` puts a faint white ring at their feet like your own cyan one. NPCs never get either, so a name or a ring always means a real person. Names fade out between 24 and 32 tiles away, and hide while a roof or an upper storey covers the person (`LevelScene.hides`). `ui/itemTooltip.ts` draws the hover for every item. Gear gets the same four parts whatever it is (`ui/gearSummary.ts`): its name, one line saying what it is, a table of stats and weapon facts with the change from what is worn, and what it requires. Weapons are compared only with one of the same style. Flavour text is left to Examine.

The HUD has four layouts, all in CSS. `styles/hud.css` is the desktop one, and `styles/mobile.css` changes it for phones in portrait, phones in landscape and tablets in portrait. A phone in landscape is often under 760px wide, so a rule for portrait phones must also ask for `(min-height: 521px)` or `(orientation: portrait)`. `gameScreen.ts` (`fitHudColumns`) measures what CSS cannot: it fills the two columns as `hudColumns` (`hud/hudColumns.ts`) says, moves the vitals and activity bar above the chat on phones, and publishes `--objectives-room`, `--hud-chat-top`, `--dialogue-height` and `--side-panel-height`. The objectives keep one place per layout, with nothing above them that comes and goes, so opening a panel, joining a party or picking a fight never moves them. `--side-width` is the width of the right-hand column, wider under a finger than under a mouse. Copy that names a gesture uses `primaryGesture()` and `secondaryGesture()` (`ui/viewport.ts`).

### Browsers without a JIT

Some browsers run JavaScript without compiling it: Edge's enhanced security, Chrome with its optimiser switched off, company policies and iOS Lockdown Mode. Script then runs several times slower, while the GPU and everything built into the browser run as fast as ever.

- **Telling:** `state/scriptPace.ts` times a small loop against a native sort, so a slow phone that does compile is not mistaken for one that does not. It takes about 3 ms where script is compiled. No WebAssembly also counts. `isInterpreted` and `restWhenInterpreted` in `state/deviceBudget.ts` are the answer everywhere else.
- **What changes there:** the device counts as constrained, which brings the smaller reach, the Medium preset and WebGL. Props whose base never changes are merged into the decor by the workers (`keepsItsBase`), so they are drawn in bulk. Hovering and the minimap update a few times a second, and people further than 8 tiles away are posed less often.
- **Writing per-frame code:** the cost is the number of steps the interpreter takes. Do not visit what cannot have changed, prefer `TypedArray.set` and other built-ins to loops, and keep small arrays, closures and vector objects out of inner loops (`lowpoly/pose.ts` and `lowpoly/measure.ts` are written that way).
- **Trying it:** start Chromium with `--js-flags=--jitless`, or `--js-flags=--no-opt,--no-maglev` for the optimiser alone.
- **Lockdown Mode** also switches WebGL off, so the game says so instead of loading. People can exclude a site from it.

### Low-poly models and the content cache

Every model, texture, skeleton and animation reaches the game in one file, the **content cache**. It follows the way classic MMO caches organise content (indexes of numbered groups, each with a checksum), but the format and everything in it are our own. There are no asset files in the repository: `packages/client/models` builds everything from code, and the cache is baked from it when the client is built or the dev server runs. It is never committed.

- **Baking:** `models/write.ts` writes the file and `contentCache.ts` runs it. The result is kept in `node_modules/.cache/containment` under a hash of the sources, so it is only baked again (about four seconds) when `models/`, `src/lowpoly`, `src/cache` or the shared package change. The Vite plugin in the same file serves it in development, reloads the page when a model changes and adds it to a production build with a hashed name.
- **Loading:** the built page preloads the cache, `src/cache/loading.ts` opens it on the sign-in screen, and the operative screens wait for it. `library()` (`src/cache/library.ts`) is the only way to read it: `prop`, `creature`, `wearable`, `piece`, `named`, `clip`, `skeleton`, `textures` and `font`. Groups are decoded on first use and kept. The chunk workers get the same bytes. Nothing may call `library()` while a module loads, because the cache is not open yet.
- **The boundary:** the client never imports from `models/`, and `models/` only imports `src/lowpoly` and `src/cache` from the client. `test/bundleBoundary.test.ts` checks both.
- **Looking inside:** open `/cache.html` while `npm run dev` runs. It lists every object, creature, garment, item, building piece and texture, shows it in 3D with its size and plays its clips. `?shelf=`, `?entry=` and `?action=` open one directly.

| File | Role |
| ---- | ---- |
| `src/cache/archive.ts`, `bytes.ts`, `wrapping.ts` | The container: a table of group names, CRC-32 checksums and sizes for each index (`models`, `textures`, `skeletons`, `animations`, `config`), then the group bodies. The whole archive is deflated once. A damaged group is refused when it is read. |
| `src/cache/schema.ts`, `records.ts` | A record is described once, with small codecs such as `list`, `maybe`, `oneOf` and `kinds`, and that description both writes and reads it and gives its type. `records.ts` holds the config records: objects, creatures, wearables, hands, the font and the texture images. |
| `src/lowpoly/model.ts`, `codec.ts`, `colour.ts` | A model is a struct of arrays. Vertices are integers at 128 units per tile, each on a joint. Each triangle has a 16-bit HSL colour (6 hue, 4 saturation and 6 lightness bits), flags (flat, glow), a render priority, an opacity and an optional texture with its own mapping. The codec delta-codes vertices and stores only the channels a model uses. `recolour` swaps colours without copying geometry. |
| `src/lowpoly/partMotion.ts` | The moving parts of an object as data: a list of moves (`blink`, `spin`, `sway`, `drift` and so on) and whether the part shows always, before or after use. `playPart` plays any of them. |
| `src/lowpoly/animation.ts`, `pose.ts` | A skeleton is a list of joints, each with a parent and a pivot. An animation is a list of keyframes; each gives every joint that moves a YXZ rotation in 1/4096 turns and an offset. `clipOf` turns one into quaternion poses. `sampleClip`, `mixPose` and `layPose` sample, blend and stack them. |
| `src/lowpoly/meshing.ts`, `materials.ts`, `weld.ts`, `measure.ts` | `meshModel` builds the buffers and lifts each face by its priority, so a decal sits in front of the surface it is drawn on. Raised faces that meet are lifted together. `bakeFormShade` darkens a character's vertex colours by how far each vertex turns away from a fixed light in its idle stance. A texture is stored painted, as a 16-colour ramp with a height per texel; the height drives HD relief and splat blending. |
| `src/lowpoly/wardrobe.ts`, `items.ts`, `itemTint.ts`, `gearColours.ts` | What the game puts together at run time: a character from its body, uniform, gear and weapon (`attireFor`), and an item from a shape and its two colours. Both work by swapping placeholder colours, which must stay distinct. |
| `src/lowpoly/wallSet.ts` | The names and measures of every piece of wall, door, window, edge, roof, sign and harbour (`PIECE`). `render/world/wallChoice.ts` picks pieces by these names and `models/bake/pieces.ts` builds each of them, so a missing one fails a test. |
| `models/kit/` | `ModelBuilder` turns shapes into faces: boxes, lathes, extrusions, facets and sheets. `hardware.ts` builds on a `Panel` (a point on a surface with its right, up and outward directions): bevelled plates and slabs, pipes, barrels, hoops, louvres and decals. `scenery.ts` has the colours (`HUE`, `NEON`), the painted finishes and shared fittings. `signage.ts` draws the stroke lettering and marks. |
| `models/body/` | The body and everything worn. `frame.ts` holds one frame per physique, `body.ts` the bare body and hair, `bulwark.ts`, `skirmisher.ts` and `adept.ts` the three gear lines, `arsenal.ts` the weapons, `streetwear.ts` the uniforms, and `keepsakes.ts` the one-off pieces. `armour.ts` lists the gear with its slot and what it hides. `figure.ts`, `stance.ts` and `motions.ts` pose the human skeleton: feet and hands are placed first and the knees and elbows bend to meet them. |
| `models/bestiary/`, `models/props/`, `models/walls/`, `models/signs/`, `models/items.ts`, `models/harbour.ts`, `models/surfaces/` | Creatures, world objects, building pieces, building signs, item shapes, the harbour, and the texture recipes with their painter. |
| `models/bake/` | Turns all of that into cache groups. Models that come out the same are stored once. A creature's `act` is sampled into five clips (idle, walk, strike, hurt, death) with only the keyframes it needs; walk, strike, hurt and death are layers over the idle. |

Spend triangles on the outline first: flat-shaded modules over a smooth dark undersuit, with dark gaps between them. A light trim round a plate reads as a knight's armour, so avoid it. Give each silhouette something uneven, such as one heavy shoulder, an antenna or a pack. Bevel only the large parts: a bevelled box costs 44 triangles and a plain one 10 to 12. Sink a flat part into a rounded limb rather than resting it on the surface, or its edges float. Keep glow to a few small accents. Coordinates snap to 1/128 of a tile (7.8 mm), so faces are drawn as small decals sized in whole units and lifted by priority, and a stencil on a suit needs cells of at least two units. A shirt hem and a waistband one unit apart can still land on the same step, so keep layered parts at least one unit apart.

Only the front of a face is drawn, so a shape with a side missing is seen straight through from behind. The kit closes shapes by itself: `slab`, `plate`, `bolted`, `moulded`, `pipe` and `run` draw every side unless one is set to `null`, and `null` is only for a side nobody can reach. Wrap cloth, sheets and open tubs in `b.lined(paint, …)`, which gives each face a back. A collar ends in a `throat`, which closes the gap round the neck. An item lying on its own has no body inside it, so `itemModel` adds the inside with `withInside`.

The tests that guard all this:

- `lowpolyFormat.test.ts`: colour packing, the model, skeleton and animation formats, outward winding, and raised faces staying joined.
- `lowpolyCharacters.test.ts`: everything people wear is on the skeleton and none of it is inside out, seams weld, feet stay on the ground and both hands stay on a two-handed weapon in every frame.
- `wardrobe.test.ts`: every wearable item shows, tiers differ, and nobody shows a placeholder colour or goes over 3,300 triangles with a weapon in hand.
- `seeThrough.test.ts`: nothing in the world, in a creature, in an item or on a person shows the ground through it, from any side the camera can reach. It names the model and the view when one does.
- `contentCache.test.ts`: the cache holds every model, texture and clip as it was designed, and every piece a wall can ask for.
