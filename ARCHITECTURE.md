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

The world is New Meridian: one street **level** (`floodline`) and two sites under it (`stillwater` and `c4-sleep`), listed in `MERIDIAN_LEVELS` (`content/meridian/places.ts`). A level is assembled from **districts**, each drawn from a blueprint and placed at an `origin`. The street level holds the Spill and Floodline side by side. `LevelDefinition.connectors` can carry bare maps with no objects between districts.

`WORLD_DESIGN.md` holds the rules for how the world is shaped, drawn and populated.

- **Blueprints** (`world/blueprint.ts`): `drawBlueprint` turns a list of steps (`room`, `building`, `link`, `exit`, `patch`, `pillars`, `track`, `hollow`, `rise`, `ramp`) into the tile map plus named `rooms` and `exits`. Every void tile touching floor becomes a wall, unless a `hollow` covers it. The upper edge of a drop of two height steps or more becomes a `barrier`. Painted tiles are applied last, over walls too.
- **Layouts** (`world/layout.ts`): every district is a JSON file, `content/districts/layouts/<district-id>.json`, checked against `DISTRICT_LAYOUT_SCHEMA` (`world/layoutSchema.ts`) when it loads. It holds the blueprint `steps`, a sparse layer of painted `tiles`, every placement (areas, anchors, objects, assemblies, NPCs, creatures, lights, decals, set-pieces) and the dressing settings. Positions are room-relative (`{ room, dx, dy }`), on an exit or link tile, or absolute. `buildDistrict` draws the blueprint, resolves the positions and calls `furnish`, which lays the set-pieces and stands a crowd in the rooms that ask for one. A bad file fails with the district id and the JSON path. `printLayout` writes the one canonical form.
- **The layouts are generated.** `scripts/meridian/` draws the city in code: `drawing.ts` is the pen (`paint`, `put`, `person`, `enemy`, `area`, `footbridge`), and each district has a file. `node scripts/meridian/write.ts` writes every layout and their index (`LAYOUT_SOURCES`). `layoutGeneration.test.ts` regenerates into a temporary folder (`LAYOUT_OUT`) and fails if a committed file differs.
- **Storeys** (`world/storeys.ts`): a building people can climb has one level per storey. A storey level names the street level it stands `above` and its `index`, shares the street's coordinates, places its districts exactly over the street's, and is `void` outside the buildings. `storeyOver` builds one from the street and `stackOf` lists the whole stack.
  - Climbing is a `climb` effect on an ordinary object (`content/climbs.ts`). `World.landingOf` keeps the climber on the same tile if that is floor on the other storey, and otherwise puts them in front of the object. A transfer inside a stack keeps the player's layer.
  - `findStoreyIssues` (`content/storeyIntegrity.ts`) checks that floors are held up, that no floor ends in thin air and that every climb leads back.
  - Players on different storeys are on different levels, so they neither see nor reach each other.
- **Viewing** (`world/planModel.ts`, `client/src/editor/`): `npm run plan -- <district> [room]` prints a district as text with its issues. The dev-only page `/editor.html` shows it as a 2D plan beside a free-camera 3D view built on the game's own renderer, lists every issue `findContentIssues` reports for it and marks them on both views. The view lives in the URL, so a link reopens it exactly.
- **Editing** (`client/src/editor/`): the same page is a map editor. Its Edit mode changes any district through pure edits (`edits.ts`), each of which rebuilds the district and refuses a change that would not load. An `EditorDocument` holds the edited layouts with undo and redo. Clicks become edits in `EditController`; `hitsAt` decides what a click selects. Saving posts to a dev-only Vite endpoint (`editorSave.ts`), which validates and builds the layout, writes it with `printLayout`, and stops Vite reloading the page so undo survives. Check runs `findContentIssues` on `contentWith(...)`, the game content with the edited districts swapped in and every level resolved again. The generator owns the shipped layouts, so carry a change worth keeping back into `scripts/meridian/`.
- **Anchors:** a district names the points other content needs (tram platform, landings, spawn, recovery) in `anchors`. Level spawns, tram stations, teleports and tests read those.
- **Footprints** (`world/districtFootprint.ts`): `footprintsOf(level)` gives the box round the tiles each district owns and a label point. `areaGoal(level, area)` gives a quest's `enterArea` goal as a walkable tile the area's own district owns.
- **Checks:** `findWorldDesignIssues` (`content/worldDesignIntegrity.ts`) enforces blueprint-drawn maps, placements inside rooms, exit widths, no floor open to the void, two ways in, creature density, connected track and fixtures against walls. `findPlacementIssues` (`content/placementIntegrity.ts`) and `findFurnishingIssues` enforce the furnishing rules against the catalogue (`content/furnishingCatalogue.ts`). `findArrivalIssues` keeps a locker, an exchange terminal and a shopkeeper where new characters arrive.

- District content is authored in **district-local** coordinates. `resolveLevel` (`world/levelLayout.ts`) stamps everything onto one `LevelLayout` and offsets every placement into level coordinates. The result, a `ResolvedLevel`, is what the server and client run on. `GAME_CONTENT.levels` holds them.
- `LevelLayout.districtAt(point)` says which district a tile belongs to, and `toLevelPoint` and `toLocalPoint` convert positions.
- Positions in effects and quests stay district-local (`{ districtId, position }`). `locate(content, districtId, local)` turns one into a `WorldLocation` (`{ levelId, position }`).
- A teleport within the same level moves the player in place without re-entering. A teleport to another level leaves and re-enters.
- An area is identified by its district and area id together, so area ids may repeat across districts.
- `findLevelIssues` (`content/levelIntegrity.ts`) rejects overlapping placements, walkable tiles that cannot be reached from the level spawn (walking, through a same-level teleport, by tram or by a climb), duplicate instance ids on a level, and spawns, teleports or recoveries that land on an unwalkable tile.
- Character records store their location district-local, `{ districtId, position }` (`server/src/characters/storedLocation.ts`), so districts can move on a level without moving anyone. `restoreLocation` resolves it on load. A character saved somewhere that no longer exists, or on a tile that is no longer walkable, wakes at that district's `recovery` point, and failing that where new characters arrive. Items the content no longer knows are set aside on the record (`setAside`) and handed back if it ever knows them again.

### How the content is laid out

- `content/catalog/` holds the world-neutral assets: gear ladders, materials, food and kits, recipes (`items.ts`), gathering nodes and crafting stations (`nodes.ts`), the furnishing kits (`cityKit.ts`, `streetKit.ts`), trams, uniques, mastery mantles, currency, the storage locker and the contracts office (`services.ts`), and the creature and dialogue helpers.
- `content/meridian/` holds the city itself: places and levels (`places.ts`), objects, people, shops, creatures, transit, its furnishing profiles (`fixtureKit.ts`) and the quests in `quests/`.
- **No engine rule names a district, quest or item of the world.** The player exchange stands in the district where new characters arrive (`marketDistrictOf`), and the contract board check counts a new character as having finished the questline that holds the starting quest.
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

A step with `either: true` is done when any one of its objectives is, and applies the matching entry of `outcomes`. A `defeated` event says whether the creature was `contained`, so a step that offers both records the right one for the container and for everyone who helped. The story's bosses that can be contained are such steps, written with `fateOf` and `endOrContain` (`span/quests/questKit.ts`); `fateReport` is the line of whoever is reported to and `fateAftermath` what people say once the quest is done. Where a person has several dialogues, the latest one whose conditions hold after a quest wins, so an aftermath is listed in `span/quests/index.ts` after the errands it should outlast, and takes `until` when a later quest should end it. `storyFlow.test.ts` resolves what each of them really says, and checks that the story always leads on between acts, that creature drops come off the creatures named, and that a direction in a journal ("X, south-east of Y") is true on the map.

### Tick model

`World.tick()` runs every 300ms on `startTickTimer`, which schedules each tick against a fixed grid so the cadence does not drift the way `setInterval` does. For each level layer with players it:

1. advances NPC and creature wander paths in **watched** chunks,
2. moves each player one tile along their path and fires `onAreaEntered` for newly entered areas,
3. sends each player their chunk changes and a `world.tick` holding only the movements they can see (see Interest management),
4. resolves pending interactions for players whose path has finished (`onPathCompleted`).

The client plays each step from the previous tile to the new one over one tick (`state/motionPlayback.ts`):

- **`TickClock`** learns the server's tick phase from `world.tick` arrivals, so each step is timed on the tick grid rather than on its jittery arrival time. It keeps a decaying envelope of how late ticks arrive.
- **`Motion`** queues each entity's steps. Rendering runs behind real time by the clock's delay (at least 10ms, at most a third of a tick), so on a normal link the next step is already queued when the current one ends. Walking stays continuous and the walk pose holds across tiles. A step that arrives later than that starts from where the entity stands rather than jumping ahead.
- `entity.to` is always the latest authoritative tile for game logic; `entity.motion` is only for drawing.

### Interest management

Levels are split into 32 × 32 tile chunks (`world/chunks.ts`). A player's **interest set** is the 3 × 3 block of chunks around the chunk they last received (`Player.interestChunk`).

- **Broadcasts:** every broadcast is `LevelInstance.broadcastNear(point, message)`, which reaches only players whose interest set contains that point's chunk. This covers chat, combat, gear changes, depletion and ground items.
- **Entering a level:** `world.entered` carries only the entities, ground items and depleted objects in the interest set.
- **Crossing chunks:** `syncInterest` sends `world.chunksLeft`, and the client drops everything in those chunks. It then sends `world.chunksEntered` with the newly visible entities, ground items and depleted objects.
- **Moving entities:** `publishMoves` gives each observer a tick only for entities its client already knows about. It sends `world.entitySpawned` for an entity that comes into view and `world.entityDespawned` for one that leaves.
- **Dormancy:** a chunk is watched while it is in any player's interest set. NPCs and creatures in unwatched chunks don't wander, chase or aggro, but respawn and depletion timers keep running. A creature whose target leaves its interest drops the target. If no one is watching it, the creature is reset at home at full integrity.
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

**The opening quest** (`content/meridian/quests/unitThirteen.ts`) walks a new operative from the red scanner at Block 12 through salvage, crafting, food, storage and contracts, then across the canal to Stillwater Works for the combat styles, study and a live containment, and back to scan in again.

**Questlines** (`content/questlines.ts`) group quests for the journal. A questline is `main` (a chapter of a storyline, such as Induction or an act) or `side` (a run of related errands), and lists its quests in story order. Every quest belongs to exactly one questline of its own kind (`tutorial` and `main` quests in main questlines, `side` quests in side ones), which `findContentIssues` enforces. The journal shows Main storyline and Side quests sections, each split by questline, and folds away questlines that are finished. Add a new storyline or quest chain by adding a questline.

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

**Combat triangle:** melee beats ranged, ranged beats psionic, psionic beats melee. `COMBAT_STYLE_INFO` in `weapons.ts` gives each style its skill (Close Quarters, Marksmanship, Psionics), offence stat (Power, Accuracy, Focus), defence stat (Armor, Deflection, Cognitive Ward) and armour line (Bulwark, Skirmisher, Warden). A creature attack rolls against the player's defence for its style (`defenceAgainst`). A creature's optional `guard` names the line it fights like: `creatureDefence` raises its Defence against the styles that line resists and lowers it against the style that beats it, and `weaknessOf` derives the weakness that study exploits. Creatures without a guard are neutral.

Creatures are content (`content/creatures.ts`) placed through `DistrictDefinition.creatures`. Consumables are `item.consumable`. Quests use `defeat` and `useItem` objectives.

**Footprints:** a creature's `size` is 1 or 2 (`shared/src/world/footprint.ts`), and its `position` is the north-west tile of its footprint.

- Range, melee adjacency, aggro distance, line of sight and `CONTAINMENT_REACH` are measured between the nearest tiles of two bodies (`isBodyWithinAttackRange`, `bodyDistance`). Nobody attacks from inside a body, so a player standing under a 2×2 creature steps out first.
- Creatures path on `LevelInstance.creatureGridFor(size)`, where a tile is open only when the whole footprint fits, so a 2×2 cannot use a 1-wide gap.
- **Body blocking:** creature bodies block other creatures, never players. `LevelInstance` keeps a body occupancy map, rebuilt each tick and updated on every creature move. Paths plan around 2×2 bodies; a creature whose next step is held by another body waits a tick and repaths around every body.
- Wander never stops on a chokepoint (`isWanderDestination`), and respawns and summons take the nearest free anchor (`freeAnchorNear`).
- Loot from a large creature drops on its footprint tile nearest the killer. The client centres and scales the rig by size (`WorldState.bodyPosition`).

### Containment

Bosses are anomalous specimens. A creature with `containment` (a `ContainmentProfile`: object class Safe, Euclid or Keter, special containment procedures, containment XP and bonus loot) can be contained instead of killed. The pure rules live in `shared/src/combat/containment.ts`.

- **Rules:** `containmentBlocker` needs Containment at or above `containmentLevelFor` (the profile's `requiredLevel`, or else the specimen's level) and the specimen at or below its threshold: a tenth of its integrity, plus a hundredth for each Research level above that requirement, at most a quarter (`containmentThresholdFor`). Containment is trained only by containing and by quest rewards; nothing is spent.
- **Server:** `world.interact` on a creature with `CONTAIN_INTERACTION` calls `CombatController.contain`, which validates, chases into `CONTAINMENT_REACH` with line of sight and defeats the creature with `containedBy`. Everyone credited gets the normal defeat rewards; the container also gets the profile's XP and loot and a `contained` quest event (the `contain` objective).
- **Pulled blows:** while a player could contain their target, their hits never take it below 1 integrity, and once it is weakened they hold fire with a notice. Attacking it again while fire is held (`finishingTargetId`) finishes it normally. Attacking a weakened specimen after fire was released (by walking off, say) holds fire again first, so stepping out of a telegraph never ends a boss the player meant to contain.
- **Client:** the context menu adds Contain, examine shows the object class and procedures, and the target panel shows the class, a threshold tick and a Contain button gated by the same shared rule. A contained creature spins down inside a shrinking field instead of falling.
- **Integrity:** `findContainmentIssues` requires a required level from 1 to the specimen's level, written procedures, and known containment loot. A unique item in containment loot must also be a rare regular drop.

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
| baton | one-handed | melee | strike | | |
| blade | one-handed | melee | slash | | |
| maul | two-handed | melee | slam | | |
| polearm | two-handed | melee | lunge | | reach 2 in a straight line (×0.9) |
| pistol | one-handed | ranged | snap shot | dart | |
| carbine | two-handed | ranged | shoulder shot | bolt | |
| rifle | two-handed | ranged | heavy shot | tracer | 7 ticks, range 9 (×1.35) |
| scattergun | two-handed | ranged | blast | pellets | range 3 (×1.15) |
| focus | one-handed | psionic | channel | pulse | |
| resonator | two-handed | psionic | invoke | wave | 6 ticks (×1.3) |

- **Damage scale** multiplies the rating before it becomes a max hit, so fast weapons hit lighter and slow ones harder. `weapons.test.ts` keeps damage per tick within a band across kinds.
- **Reach:** a melee weapon with `range` above 1 hits targets up to that many tiles away in a straight cardinal line, with line of sight.
- **Two-handed grip:** wielding one returns the `secondary` item to the inventory, and equipping a secondary item lowers a two-handed weapon (`slotsFreedFor` in `gear/equipment.ts`).
- **Client:** `combat.hit` carries the attacker's `weapon`. `lowpoly/motions.ts` holds each motion's keyframes for `CharacterRig`, `state/attackTiming.ts` sets its duration, and `ProjectileLayer` draws each projectile kind with its own shape, flight speed, muzzle flash and impact.

On the client, `lowpoly/bestiary/` holds one `CreatureDesign` per `CreatureModel` and `render/actors/creatureRig.ts` draws it. Every rig implements `EntityRig`, so the renderer can drive attack, hurt and death animations from `combat.hit` and `combat.death` messages. `hud/combatOverlay.ts` draws hit splats and overhead bars, and `hud/vitalsPanel.ts` draws your integrity and the target panel.

**Animation timing and effects (client only):**

- **Contact sync**
  - `state/attackTiming.ts` gives each motion a duration and a contact fraction, and every contact is a keyframe in `lowpoly/motions.ts`. Melee motions hold briefly at contact as hit-stop.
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
- **Particles:** `render/particleLayer.ts` keeps two instanced voxel-cube pools: solid, and additive glow. Effects are typed presets (`PARTICLE_PRESETS`) fired for:
  - melee sparks, misses and weapon-tip trails
  - per-kind projectile impacts
  - deaths and containment
  - resolved telegraphs and depleted nodes
  - entity cues
- **Cues:** the server broadcasts `world.entityCue` for level-ups, heals and each gather or craft action (`EffectHost.cue`), so nearby players see them. A work cue plays a client-only chop that holsters ranged and psionic weapons.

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
- **Client:** `render/items/groundItemLayer.ts` renders each item from its voxel model, with a gold halo if it's yours and cyan if it's public.

### Gathering and crafting

- **Shared rules** live in `shared/src/crafting`:
  - `GatheringSource` and `gatherChance`;
  - `RecipeDefinition`, `craftingBlocker`, `craftOnce` and `STATION_INFO`;
  - `tierForLevel`, which maps a skill level to a world tier (1, 5, 8, 12, 16, 20, 25, 30 and 35 start tiers 1–9).
- **Content:** a resource node is a world object whose interaction carries `gather`. A station is a world object whose interaction runs the `openCrafting` effect. Recipes live in `content/recipes.ts`, keyed `station:output`.
- **Server:**
  - `GatheringController` and `CraftingController` drive a repeating `player.activity` on the tick.
  - Walking, interacting, teleporting or leaving cancels it.
  - Node charges and depletion are per `LevelInstance` layer, broadcast near the node as `world.objectDepleted` and included in `world.entered` and `world.chunksEntered`.
  - The server re-validates the open station, skill level and materials on every craft.
- **Quests** use `gather` and `craft` objectives. The matching `gathered` and `crafted` events carry counts.
- **Integrity:** `findCraftingIssues` (`content/craftingIntegrity.ts`) enforces the crafting rule. Every equipment and consumable item needs a recipe at the right station, at or above the item's equip requirement. Every ingredient must trace back to a node or creature drop placed in some district. Items marked `unique` (`content/catalog/uniques.ts`) are the exception: they must have no recipe and must be a rare (chance below 1) drop from a placed creature at or above their equip requirement.

### Trams and the world map

The tram network is content: **stations** (a district, the area that counts as the platform, and an arrival tile) and **lines** (ordered station lists). The city has two stations, the Spill and Floodline, joined by the Night Express (`content/meridian/transit.ts`). `buildTramNetwork` (`content/tramNetwork.ts`) resolves each station onto its level as `GAME_CONTENT.tram`. The pure rules live in `shared/src/world/tram.ts`.

- **Discovery:** entering a station's area sets the flag `tram:<stationId>`, and so does the `discoverStation` effect. A station with `alwaysKnown: true` (Floodline) is known to everyone. `SelfState.discoveredStations` lists them for the client.
- **Stations:** every station has exactly one tram car, parked on `track` tiles (`T`, not walkable). The track runs on through the platform room and out of it at both ends, and the car is reached from a platform beside it. The car's pieces run the `openTramMap` effect, which sends `tram.mapOpened` for the station the player is standing in. `tram-stop` pylons are scenery.
- **Riding:** `tram.board { destinationStationId }` is refused unless the player stands in a station area and has found the destination. The destination must be on one of the lines through the origin (`linesThrough`), since a station's single car serves only those lines. Rides never change lines, so `tramStops` counts hops along the shared line. `TramController` then runs a `player.activity`:
  - **Boarding** lasts `TRAM_BOARDING_TICKS`. Walking, interacting, teleporting or taking damage cancels it.
  - **Riding** lasts `tramRideTicks(stops)`: at least 3 seconds, plus 2 ticks per stop beyond that. The rider stays put, every intent except chat is ignored, and creatures drop and ignore them. The client shows the in-car view between `tram.departed` and `tram.arrived`.
  - **Arrival** teleports the rider to the destination platform. A rider who disconnects mid-ride is saved at the destination.
- **World map** (`hud/worldMap.ts`, the M key or the minimap's Map button): a full-screen map that pans (drag), zooms (wheel, pinch or the buttons) and recentres on you, with a level dropdown listing every level. It draws each level from its assembled layout with district names and tiers, tram lines and stations, and the player. Districts holding the tracked quest's objectives (`objectiveDistricts`) are outlined. A tram stop opens the same map in transit mode, with a destinations sidebar (a bottom sheet on narrow screens) listing only the lines the platform's car serves, with a Ride button per reachable stop. Known stations are also tappable on the map.
- **Integrity:** `findTramIssues` checks that each station resolves to a placed district and area, has a walkable platform inside that area, exactly one tram car on track that runs out of the platform at both ends with a platform beside it, and is on a line. It also checks that lines only list known stations and that every tram stop sits inside a station area.

### Multi-tile assemblies

Anything bigger than one tile, such as a tram car or a bridge, is an **assembly** (`shared/src/world/assemblies.ts`, content in `content/assemblies.ts`). It is a grid of single-tile pieces, and each piece is an ordinary world object with its own voxel model, built so its edges meet its neighbours exactly.

- **Definition:** `pieces` maps one character to `{ objectId, turns }`, and `layout` draws the grid in rows like a district map, with a space for an empty cell. `turns` rotates a piece by quarter turns, so one model covers both sides of a symmetric object (the far side of a tram car is the near side turned twice). Pieces that are mirror images, like the two noses of a tram car, need two models.
- **Stretching:** `stretchRow` names a row that repeats `span` times when placed, so one bridge or catwalk definition fits any gap.
- **Placement:** a district lists `assemblies: [{ instanceId, assemblyId, position, facing, span }]`. `position` is the top-left tile of the placed (rotated) footprint. `resolveLevel` expands each one into object placements with instance ids `<instanceId>/<column>,<row>`, so the server, the client and the integrity checks only ever see single-tile objects.
- **Installations:** crafting stations, lifts, rifts, the Knock and double doors are installations (`content/installations.ts`): an existing core object grown into an assembly with the same id. Each kind draws a layout around `C`, the core, and names its other pieces. `buildInstallations` derives a piece object per part that copies the core's name, interactions and door and `countsAs` the core, or a walkable floor piece with no interactions (aprons, scars). Districts place one with `install(instanceId, coreId, coreTile, facing)`, so the core keeps its tile and the rest grows to the sides and front. Door state, passage access and quest objectives all key on the core (`doorKeyOf`, `countsAs`), so both leaves of a double door open together. On the client every piece of an assembly shares one seed, so animations stay in phase, and a door group slides as one when you are near any leaf.
- **Decks:** a world object with `deck: true` makes its tile walkable even over a gap (void or coolant). Bridges and catwalks are built from decks. Every walkability grid comes from `createObjectWalkabilityGrid`, which applies blocking objects and decks together.
- **Floor scatter:** `render/world/floorScatter.ts` sprinkles pebbles, grit, flakes, bolts, leaves and tufts over floor tiles per chunk, seeded by tile so it never changes, to break up flat textures. Tiles holding an object are left clear. Scatter dithers out between 26 and 38 tiles from the camera, where each piece would shrink to a twinkling pixel. Beside another cover, a tile spills some of its neighbour's pieces towards it, and pieces follow the ground's slope.
- **Litter:** floor clutter (`content/litterObjects.ts`, including rubble and gravel piles) is ordinary objects with `blocksMovement: false` and no interactions. Objects without interactions are never picked, so clicks fall through to the tile underneath. The `cable-run` assembly stretches litter across several tiles.
- **Integrity:** `findAssemblyIssues` checks that each layout is rectangular, uses only known pieces and objects, and has a valid stretch row, and that every placement names a known assembly with a sensible span. Expanded pieces count towards the "two objects share a tile" check.

### Personal storage

`shared/src/gear/storage.ts` holds the pure `deposit`, `depositAll` and `withdraw` rules. `CharacterRecord.storage` is a list of stacks. Everything stacks there, up to `STORAGE_CAPACITY` (200) different items, and quest items are refused. A world object with the `openStorage` effect opens a session (`player.storageOpen`). Walking, interacting or teleporting closes it. The server ignores storage messages unless a session is open.

### Gear on the character model

`lowpoly/wardrobe.ts` dresses a character. `attireFor(appearance, gear)` returns one merged body model and the held weapon.

- `EQUIPMENT_SHAPES` in `shared/src/gear/slots.ts` lists the shapes each slot accepts. `findContentIssues` rejects an item whose icon is not one of its slot's shapes.
- An item is drawn by the first of these that fits: its weapon kind, its own entry in `ONE_OFFS`, or its motif and slot in `GEAR_PIECES`. `client/test/wardrobe.test.ts` fails when a wearable item would not show.
- `UNIFORM_ISSUE` gives each uniform its garments and colours. A worn item replaces the garment in its slot and hides the body kits it covers.
- There is one body frame per physique (`lowpoly/frame.ts`). Body type and height scale the whole figure.
- **Forms:** ladder gear carries `GearVisual.form`, one per material tier (`GEAR_FORMS`: scrap, ferro, plasteel, duralloy, sinter, vaultGlass). Uniques leave `form` out and keep their base shape. Every ladder piece also carries its tier's glow as `emissive`, which lights visors, cores and emitters.
  - Worn and held pieces recolour one low-poly model per line and slot, and `wardrobe.test.ts` requires every tier of a piece to have its own colours.
  - Icons run `iconForm` (`render/items/itemFormPasses.ts`).
  - The power hammer (`maul`), pistol, carbine and rifle swap their head or receiver per form (`render/items/weaponHeads.ts`).
  - Icons are then remapped by `reshapeForForm` (`render/voxel/formReshape.ts`): lopsided, squat, tall, rounded, slabbed or shattered.
  - `client/test/gearForms.test.ts` requires every pair of tiers of a line and slot, and of every weapon kind, to differ by at least 20% in the bounding-box-normalised silhouette of their icons.
- **Back line:** every armour line has a craftable back piece per tier: a bulwark Barrier (`shield`, a generator throwing a hard-light lattice), a skirmisher Pack and a warden Cloak (`cape`). Eyes, implant, utility and secondary stay unique-only.
- **Look:** gear is near-future military and street tech, not medieval. Helmets are sealed with visors, the bulwark torso is a segmented carapace with a power spine, the warden head is a hood with a neural crown, scrap gear is bound with grey tape, and melee weapons have no crossguards.
- **Gear gallery:** the dev-only page `/gear.html` (`client/src/gallery/`) shows every ladder tier on mannequins and as icons. Query options: `forms=ferro,sinter`, `lines=bulwark`, `facing=north`, `scale=1.5`, `icon=130`, `one` (one weapon per line), `mannequins` (no icons) and `components` (materials and kits).

### Economy

`shared/src/economy/shop.ts` holds the pure buy and sell rules (`purchase`, `sale`, `sellPrice`). Shops are content (`content/shops.ts`), and an NPC gets a "Trade" action through `shopId`. Dialogue can open a shop with the `openShop` effect. `ShopController` holds one session per player, checks that the keeper is still close by, and closes the session when the player walks or teleports.

### Market

The Site exchange is a player order book. The pure rules live in `shared/src/economy/market.ts`, and `MarketController` (`server/src/gameplay/marketController.ts`) holds the live book.

- **Access:** the `openMarket` effect opens a session, like storage. Only the `exchange-post` object runs it, and `findContentIssues` refuses one placed outside the arrival district (`marketDistrictOf`). The server also refuses to open the market anywhere else. Walking, interacting or teleporting closes it.
- **Tradable items:** anything that is not a quest item or currency. Every item's default price is its `value` (at least 1); players may post any whole price.
- **Escrow:** placing an order takes its escrow from the inventory straight away: the items for a sell order, `price × quantity` scrip for a buy order. Each character holds at most `MARKET_ORDER_LIMIT` orders.
- **Matching:** `matchOrder` runs when an order is placed. A buy fills from the cheapest sell orders at or below its price, and a sell fills from the highest buy orders at or above its price; ties go to the older order. Trades happen at the resting order's price, so a buyer who bid high gets the difference back. A player's own orders never match each other.
- **Collection:** proceeds wait on the order (`uncollectedItems`, `uncollectedScrip`) until the owner collects them at the exchange, so offline traders and full packs lose nothing. Cancelling returns the unfilled escrow the same way. An order disappears once it is closed and fully collected.
- **Persistence:** orders live in the `market_orders` table (`persistence/marketRepository.ts`) and are loaded at boot. The trader's character is saved after every market action, so escrow and the order book never disagree after a crash.

### Contracts

Repeatable daily and weekly work. The pure rules live in `shared/src/contracts`, the pool in `content/contracts.ts`, and `ContractController` (`server/src/gameplay/contractController.ts`) applies them.

- **Definitions:** a `ContractDefinition` has a cadence, a tier, `requires` conditions (usually `questCompleted` for district access plus `combatLevel` or `skillLevel`), one objective (`defeat`, `contain`, `gather` or `craft` over a list of creature or item ids) and reward effects. The `contract` helper derives scrip, XP and commendations from the cadence and tier.
- **Periods:** daily boards turn over at midnight UTC and weekly ones at Monday 00:00 UTC (`contractPeriod`, `contractPeriodEndsAt`). The server clock is injectable through `GameplayOptions.now`.
- **Boards:** each character keeps a `ContractLedger` on its record. `refreshContractLedger` rolls `CONTRACTS_OFFERED` contracts per cadence (3 daily, 2 weekly) from those the character is eligible for, seeded by character and period so a board never changes within its period. Rolls favour the top two tiers the character qualifies for. The server refreshes on login, on opening a board and every 200 ticks, and announces new boards.
- **Progress:** every quest event also goes to `advanceContracts`, so kills, containments, gathering and crafting count anywhere. Completed contracts are paid only at a board (`contracts.claim` needs a session opened by the `openContracts` effect). Clearing a whole board pays `SWEEP_BONUS_COMMENDATIONS`.
- **Commendations:** `directorate-commendation` is a currency item, so it cannot be traded on the market. The Contract Board's second interaction opens the `contracts-office` shop, whose `currency` is commendations (`shopCurrencyOf`).
- **Integrity:** `findContractIssues` checks ids, that creatures are placed (and containable for `contain`), that `gather` items have a node and `craft` items a recipe, that a board is placed, and that a character fresh out of the opening quest qualifies for a full board of each cadence.

### Social: parties, contacts and chat channels

`SocialController` (`server/src/gameplay/socialController.ts`) owns chat, parties and contacts. Pure rules live in `shared/src/social`.

- **Chat:** `chat.say` takes a `channel` (`local` near the speaker, `party`, or `site` to everyone online, limited to one message every five seconds). `chat.whisper` resolves the recipient by name among online players and, failing that, tries longer prefixes of `to + text` so unquoted multi-word names work. The client parses slash commands with `parseChatInput` (`/p`, `/s`, `/w`, `/r`, `/invite`, `/friend`, `/leave`, `/help`).
- **Parties:** held in memory, up to `PARTY_SIZE_LIMIT` (5). The leader invites by name, invites expire after `PARTY_INVITE_TICKS`, and a party disbands below two members. Leaving the world leaves the party. Members get `party.state` (name, combat level, district and integrity) whenever it changes.
- **Shared credit:** when a creature dies, `CombatController.creditPartyMates` raises a `defeated` event for every party mate of a credited player who is on the same layer with the kill inside their interest set. They get quest and contract credit, not XP or loot.
- **Layers:** `World.spawn` prefers the layer holding the most of a player's party mates, so a party moving between levels lands together.
- **Contacts:** `CharacterRecord.friends` persists a list of `{ characterId, name }`, found by name online or through `CharacterStore.findByName`. `friends.state` reports who is online and in which district, refreshed on login, logout and every 20 ticks when it changes.

### Item sprites

`render/items/itemModels.ts` builds a voxel model per `ItemIconShape`, colored from the item's gear visual where it has one. `render/items/itemSprites.ts` renders each model once, in an offscreen WebGL context, into a cached data URL. That URL becomes the inventory, loadout, shop and creator icon.

### Dialogue

A `DialogueDefinition` has ordered `entries`. The first entry whose conditions pass picks the start node, which lets one NPC react to quest state. Nodes can apply effects on entry. Options can be gated by conditions and can apply effects. Text supports the `{name}`, `{subject}`, `{object}` and `{possessive}` templates. The `talkedTo` quest event fires **after** the entry is chosen, so the dialogue for the current step is the one shown.

### Persistence

`node:sqlite` stores accounts, sessions and characters. A character is one JSON `record` column holding a full `CharacterRecord`. Schema changes are appended to `MIGRATIONS` in `persistence/database.ts`, which tracks the version with `PRAGMA user_version`. Online characters autosave every 60 seconds and save on disconnect.

To move to Postgres, re-implement the three repository classes. Nothing else touches SQL.

### Client rendering (Three.js, low-poly)

Everything in the world is built procedurally; there are no model or texture assets. The models, walls, roofs and ground are low-poly (see [Low-poly models and content pack](#low-poly-models-and-content-pack)). One world unit is one tile. Tile `(x, y)` maps to world `(x, 0, y)`.

- **Materials** (`voxel/voxelMaterials.ts`, `voxel/fieldLights.ts`, `voxel/hdSurface.ts`) come in three kinds: `solid` (lit), `emissive` (unlit, so it feeds bloom) and `glass` (transparent). Emissive gain rises with a colour's chroma, so saturated neon reaches bloom with a coloured halo while white screens stay modest. Lit materials take field lights, ground fog and rain. In rain, open ground darkens a little in direct light, gathers puddles at its own height and mirrors every field light as a long streak stretched toward the viewer. Open ground and its height come from the sky mask (`world/skyMask.ts`): walkable floor outside every building room, at the storey that really lies open to the sky. The folder keeps its old name until the last voxel models (item icons and wall lights) are gone.
- **`world/levelScene.ts`** streams the level in 32 × 32 tile chunks (`world/chunkView.ts`). A `ChunkView` is a queue of small build steps (`build(deadline)`), so no single frame builds a whole chunk:
  - **Order:** the chunks around the camera's chunk are built within a 5 ms budget each frame, and join the scene only when finished. While the camera moves, `stream` keeps an eased heading, also queues the chunks one further out that lie ahead of it (`PREFETCH_RADIUS`), and ranks every chunk by distance less how far ahead it lies, so the ground in front is built first.
  - **Workers:** in the game the heavy part of a chunk (`planChunkStructure` in `world/chunkStructure.ts`: floor, walls, roofs and the storeys above) runs in a pool of up to three module workers (`world/chunkMesher.ts`, `world/chunkWorker.ts`), started with the renderer; a constrained device has one. Each worker resolves the level from `GAME_CONTENT` by id and posts back typed arrays, wall bands already merged. Every queued chunk asks for its structure at once; a free worker takes the most urgent request by the scene's live ranking, and a disposed chunk cancels its request. A second job for each chunk (`requestObjects`, `world/chunkObjects.ts`) does the same for its objects: the worker builds their models (keeping the last 160 it used, `MeshShelf`), merges decor per band and builds the floor scatter, and sends geometry only for the models that stand alone and that the client does not hold yet (`ObjectLibrary.held`). For every model it sends the facts the client places it by (`ObjectFacts`: height, footing, glow, moving parts). Each worker says when it has booted, and a job that then runs past 20 s fails and its worker is replaced (after three such timeouts, a worker that never boots, or any worker error, the pool gives up). A failed job, the editor and tests build the same structure on the main thread in small steps.
  - **Memory budget** (`state/deviceBudget.ts`): a phone, a tablet (an iPad reports a Mac user agent with touch points) or a machine reporting 4 GB of memory or less is **constrained**. It builds in one worker, only the 3 × 3 chunks around the camera with no prefetch ahead, and keeps at most 12 chunks (`StreamReach.keep`): past that, the chunks outside the build reach that `priorityOf` wants least are dropped first. It also defaults to the Medium graphics preset (`defaultSettingsFor`). Its chunks **release their vertex arrays once uploaded** (`world/releasedArrays.ts`), so nothing may read a chunk mesh's vertices back. When a lost WebGL context is restored, `GameRenderer` drops every chunk (`LevelScene.rebuildAfterContextRestored`) and they rebuild behind placeholders.
  - **Placeholders:** every chunk queued to build that is not built yet stands in as a cheap placeholder (`world/chunkPlaceholder.ts`): one quad per tile at its floor height in that tile kind's colour, and flat building faces with their windows and roofline neon where the built wall will have them (`world/standInFacade.ts`). A placeholder takes a few milliseconds, so the walker never sees a void.
  - **Ground** (`world/groundMesh.ts`) is one low-poly mesh per chunk. Hard floors are quads that share a texture from the library (`lowpoly/surfaces.ts`), picked with their tint in `groundLooks.ts`, or in the city from the painted zone in `cityGround.ts`. Natural ground is a lattice of three by three points a tile whose vertices carry four texture weights, so cover kinds blend by the height of their textures instead of meeting at a line. `surfaceSheet.ts` collects vertices and faces and knows how to lay lines, rings, stains and rectangles on a sloping floor; `groundMarks.ts` uses it for decals, door aprons and thresholds, cracks, puddles and manholes, `groundLetters.ts` for painted lettering and `trackMesh.ts` for rails. Loose litter (`floorScatter.ts`) is a second mesh of small pieces and reeds.
  - **Heights:** a tile stands `STEP_HEIGHT` (half a tile) up per height step. Everything that stands on the ground adds `groundAt` (`world/ground.ts`), characters ease towards it, and clicks walk the height field with `rayGround`. Natural ground leans towards walkable neighbours one step away, and the mesh and `groundAt` share one lattice, so characters, props and litter stand on the drawn ground.
  - **Stamps:** walls, doors, glass, edges and roofs are laid from small low-poly pieces. A stamp (`world/stamps.ts`) is a piece built once from the kit in `lowpoly/walls/`; `BatchSheet.stamp` copies it into a chunk's batch with a turn, an offset and a tone.
  - **Walls** (`world/buildingWalls.ts`) choose a face for each side of a wall tile by what it looks onto (`exposureAt`): the street finish of its material toward the open air, and a room finish toward a room. Rooms come from an interior mask (`interiorMaskOf`): floor enclosed by building walls, glass and doors, where a track's mouth through a wall seals too. So a concrete pad outside a building is outdoors.
  - **Windows** are holes in both faces of a wall at the same place (`windowAt`), with a translucent pane between them from the window kit (`lowpoly/glazing.ts`), so what you see through one is really there. `glass` tiles are screens with posts and a header (`world/glassWalls.ts`).
  - **Doorways** (`world/doorways.ts`, `doorFrames.ts`) take their style from the wall they are cut through. `doorwayAt` reads the run, depth and jambs off the layout, so a wide doorway has one threshold and one header and turns with its wall.
  - **Edges** (`world/edgePieces.ts`): `fence` and `barrier` tiles are street fencing and blast blocks at ground level. On a storey or a drop they are a glass railing and a parapet, drawn only along the sides that fall away.
  - **Roofs** (`world/roofs.ts`, `roofMesh.ts`) are a view layer: rooms stay the gameplay truth. A building is a room of the interior mask with the walls, glass, doors and track mouths around it, joined across shared walls (`roofPlanOf`, cached per layout). A roof is a deck, a parapet and the plant that suits the wall material. `signOf` (`world/signs.ts`) writes the name of the largest place inside the building over its street door.
  - **Cutaway:** walls are merged in eight-row bands into a `FadeBatch` (`world/fadeBatch.ts`). To fade a wall between the camera and the player, the batch drops that tile's triangles from its index buffer and shows the tile alone with the faded materials. The roof of the building the player stands in is hidden, and any roof that crosses the line from the camera to the player fades.
  - **Storeys above and below** (`world/storeyShells.ts`, `storeyCut.ts`): the street's chunks also draw the outside of every storey over them as shells, with the floors, walls, windows and climbs of that storey. The player's own storey is a `LevelScene` of its own, while the street's scene stays alive under it. `StoreyCut` lifts away the shells above the player, and those that stand between the camera and the player.
  - It mounts **wall lights** automatically (`world/wallLights.ts`): every area gets one on a plain wall beside free indoor floor roughly every five tiles, away from doors, and each authored zone light snaps to the nearest such wall within a few tiles (an unsnapped one stays as an invisible fill at head height). In a district whose `ambience.fixtures` is `'failing'` they burn warmer, dimmer and some flicker. Lit windows spill a little light onto the outdoor tile in front of them, and lit runs of roofline neon cast a pool of their own colour at the foot of their wall, at least six tiles apart.
  - **Shader warm-up.** The lit shaders run to 100 KB and take up to 800 ms each to link, so `world/shaderWarmup.ts` compiles every world material when the first level is built. A material added to the world belongs in the warm-up.
  - **Water** (`world/liquidSurface.ts`) draws in one pass (`forceSinglePass`) and shares one program between palettes. It is a quad per tile whose corners carry their distance from the shore, so it runs from a clear, lighter shallow band to a darker, more opaque middle. Foam follows a wobbled shore distance rather than tile edges, and it leans toward the horizon colour at grazing angles. `floodlineHarbour.ts` draws the open water, the launches and the far bank past the city's quays.
  - Every object that glows **lights itself**: its glow colour, centre and size come from its lit faces (`propGlow` in `lowpoly/props/outline.ts`, cached per model variant), unless the definition sets its own `light`.
  - It places object models from a cache of eight variants per model. Everything in a chunk is static: its matrices are frozen when it is built (`freezeMatrices`), so whatever moves a part, a door, a ring or a depleted object calls `updateMatrix` on it. Props with no interactions, door, light or moving parts are **decor**: they are merged per eight-row band into one static mesh and are not in `LevelScene.objects`. Other objects keep their own group so they can be picked, animated, slid open or ringed as objectives.
- **Ambience** (`world/ambienceBlend.ts`): the renderer averages the darkness, tint and fog of every district or connector tile within 3 tiles of the camera focus, then eases toward it, so crossing a district boundary blends over about 6 tiles.
- **Sky** (`sky/`): a dome drawn first and at the far plane, behind everything (`skyDome.ts`), coloured from the blended ambience (`skyLook.ts`). The horizon lies between the fog and sky colours, lifted toward white by day and leaning to the district tint after dark; the zenith deepens toward blue by day and falls to near black at night, quickly enough that a dark district's horizon glows as a band of light pollution. A soft sun (or moon) glow lies along the key light, drifting clouds sit within about 15 degrees of the horizon, and the ring habitat's arch rises from the north and south horizons as a band about four and a half degrees across that fades into the horizon haze and widens only a little overhead (`ringHalfWidth`), so it never flares near the horizon; it is faint by day and nearly opaque, with city lights, after dark. A level with no sky gets only its fog colour. Sky colours are authored in display space and passed through the inverse of the ACES curve (`toneCurve.ts`), so the output pass shows them as authored instead of washing them toward white.
- **Enclosing rock** (`world/enclosingRock.ts`): a level with `depth` below 0 stands in rock, so its rooms never float over the fog. Every void tile, and 60 tiles past the plan on every side, is a column of dark rock in the district's tint whose top is the wall top, rising in terraces from 5 tiles out from the nearest room to about 28 units. Rock within a little over a tile of the line from the camera to the player is cut away near the player, and the camera keeps its clearance over the rock. Entering any level fades in from black once its near chunks are built (at most 1.5 s), so a lift ride does not pop.
- **Air** (`sky/air.ts`): one fog for every world material, measured from just in front of the camera's focus (`SceneLook.followFocus`), so zooming out never fogs the player. A near haze in the district's fog colour, thicker after dark and thinner by day, never covers more than 60 %; beyond it a second fade reaches the sky's horizon colour at the edge of the streamed window. Both colours go through the same inverse tone curve as the sky, so the street meets the horizon exactly. Lit faces take a third of the haze, so windows and signs still read at a distance. `fogAt` mirrors the shader for tests.
- **Minimap** (`hud/minimap.ts`) and **world map** (`hud/worldMap.ts`): both paint the level's tiles through `hud/tilePainter.ts`. The minimap redraws only a window around the player at 7 pixels per tile after about 24 tiles of travel. On a storey, both show that storey over the dimmed street. The world map lists the street-level and underground maps, and shows the player's own storey when they are upstairs.
- **`render/actors/`** draws characters and creatures from the low-poly models.
  - `characterRig.ts` is `CharacterRig`. It dresses a `CharacterAppearance` and its gear through `lowpoly/wardrobe.ts`. Looks are cached and counted, so NPCs that look the same share geometry.
  - `skinnedModel.ts` turns a model into skinned meshes. Every vertex follows one joint, and one skeleton moves the body, weapon and tool meshes of a rig. A rig owns a bone texture, so call `dispose()` when it leaves the scene.
  - `performer.ts` picks and blends the motion. Its modes are idle, move, ready, attack, work and death. It crossfades on a change of mode, drives the stride by distance travelled so feet do not slide, and blends walking into running by speed. An attack on the move uses only the upper body. Hurt is a flinch on top, and the cape joint swings with speed.
  - `creatureRig.ts` is `CreatureRig`. It plays the `CreatureDesign` that `lowpoly/bestiary/index.ts` names for a `CreatureModel`, and all creatures of a model share their geometry. A design is a list of bones, a `build` that sculpts each bone's part and an `act` that poses them from one `Moment`: time, distance travelled, pace, strike, hurt and dying. `strike` runs from a small wind-up below zero to 1 at the shared contact time. Legs use `act.leg`, which solves the hip and knee so a planted foot stays on the ground while the body lunges, flinches or sinks. `height`, `reach`, `accent`, `spirit` and `muzzle` tell the renderer how tall it is, how far its limbs swing (for culling), how it glows, whether it fades to motes and where its shots start.
  - Every rig plays its own death, so `GameRenderer` never tips a body over.
- **`gameRenderer.ts`** handles:
  - renderer setup: ACES tone mapping, soft shadows from a key light that follows the focus from the south-south-west (so the two wall faces the default camera sees read differently), and a hemisphere fill;
  - local lights, reassigned to the nearest 96 sources every quarter second (`lightAssignment.ts`) and shaded as omnidirectional **field lights** inside the voxel materials (`voxel/fieldLights.ts`), with no shadow maps. Field lights are binned into a 64 × 64 grid of 2-tile cells around the focus, holding up to 16 lights per cell they can reach, so each fragment only shades the lights listed in its own cell. Lights beyond the 96 fade out at the edge;
  - an ambient floor: the hemisphere fill and key light dim with district `darkness` and under a dark sky, but never below a readable minimum that holds whatever the tint or sky colour, so dark districts keep their mood without hiding the floor. Darker districts carry more of their tint into the fill, and the key light leans toward the sky's hue;
  - bloom post-processing and a finishing grade that follow `darkness`: by day a gentle contrast curve, after dark a lift in the shadows, a lighter vignette and stronger, wider bloom;
  - a night look (`nightLookFor`): after dark the fill and key drop by about a quarter, so lamp and neon pools stand out from the ground around them, the ground mist dims to just above the ground's value and glows around lamps, and emissive cores bright enough to bloom turn white-hot before tone mapping while their bloom keeps its colour, so lamps and neon carry a dark district;
  - entity sync and interpolation;
  - quest markers and hover, self and click markers;
  - raycast picking: entities, then objects, then walls block, then the ground plane resolves to a tile.
- **HD mode** (the `hd` graphics setting) adds detail by algorithm, still with no assets. It comes with the Ultra preset (a profile saved on Ultra before HD existed turns it on, so it stays on Ultra), H toggles it in the game, and the editor preview has an HD button (`hd=1` in its URL). It has two halves:
  - **Materials** (`voxel/hdSurface.ts`, patched into the lit ground materials by `fieldLights.ts`): each fragment takes a finish from its own colour. Bright, neutral colours (concrete, steel, paint) read as glossy, while saturated or dark ones stay matte. The finish sets a Blinn-Phong highlight from the key light and every field light, plus a Fresnel sheen of the sky. World voxels also take a two-octave grain from their local position, which tilts the normal and shifts the albedo a little and fades out before it would shrink below a pixel. Characters take the finish without the grain, because their voxels are too small for it. The switch is the `fieldHd` uniform, so toggling HD relinks no program and the shader warm-up still covers it.
  - **Post pass** (`hdPass.ts`, after the scene render and before bloom) works from the depth buffer:
    - ambient occlusion from a 16-sample spiral reaching about a tile, faded out from 45 to 140 tiles away and blurred with depth-aware weights;
    - lit ridges and shaded valleys at voxel edges, measured at a step scaled to how many pixels a level voxel covers, so they fade out when zoomed far out (bright pixels such as lamps and neon skip both kinds of shading);
    - reflections on flat floors: the reflected ray is marched across the screen (perspective-correct, at most 360 pixels), reaching 1.5 tiles on dry, matte ground and up to 8 on wet or polished floors. The reflection is blurred more the further the ray travels, and fades at the screen edge and toward the end of its reach.
  - **Reflectivity mask:** each ground fragment writes how much it mirrors into the alpha of the scene target (as `1 - alpha`), less the fog and mist in front of it. It writes the mask only inside `SceneLook.render` (`fieldMirrorMask`), because the portrait studio, item sprites and editor thumbnails share these materials and draw to transparent canvases.
  - The composer's two render targets carry depth textures only while HD is on, so with HD off the pass costs nothing.
- **`cameraRig.ts`** is the orbit camera. Drag or middle-drag orbits, Q/E or the arrow keys rotate and tilt, the wheel zooms, and Home resets. It tilts from 10 to 82 degrees and pulls back from 3.5 to 30 tiles. It keeps its eye 1.2 above the ground under it and halfway to the player (`clearedEyeHeight`), rising at once and easing back down, so it never sinks into a slope. Its near plane grows with the zoom from 0.3 to 0.9 for depth precision.
- **`portraitStudio.ts`** is one shared offscreen WebGL renderer that draws every `AvatarPreview` (creator, roster, dossier) into its own 2D canvas. It avoids exhausting browser WebGL contexts.

To add a look:

- **New object:** add a `prop((b, moving, variant) => { … })` design to a file in `lowpoly/props/` and to that file's list, which `props/index.ts` registers by `WorldObjectModel`. Build it at its true size in tiles with its front facing south (+z). `moving(at, motion, build)` adds a part that `kit.ts` motions animate: `blink`, `spin`, `sway`, `slide`, `pump`, `rise`, `flicker`, and `onceUsed`, `unlessUsed` and `uponUse` for objects that change once a player has used them. Height, light and hover size are measured from the finished model. `props.test.ts` checks its footprint, its triangle budget and every motion. A building draws every door through `doorway` and every floor through `storeys` (`props/scale.ts`), which refuse anything a person would not fit, and is listed in `BUILDING_MODELS` so `playerScale.test.ts` measures it.
- **New assembly piece:** the same, but ignore the variant and draw edges that continue across the tile border, so neighbouring pieces join without a seam.
- **New creature:** add a `CreatureModel` id, a `creature({ … })` design in `lowpoly/bestiary/` and its line in `bestiary/index.ts`. `bestiary.test.ts` checks its budget, its footing through every motion, that each motion moves it, and that an accent glow shows from above.
- **New gear model:** build it in its line's file under `lowpoly/` and add a `GearPiece` to `armour.ts`, or add a one-off to `keepsakes.ts` and name it in `ONE_OFFS` in `wardrobe.ts`.

The HUD is plain DOM (`ui/dom.ts` → `h()`), with one class or factory per widget in `hud/`. `hud/interactionBubble.ts` is the cursor-following hover bubble: primary action, NPC title, objective tag, and left/right-click hints. `hud/speechLayer.ts` projects overhead chat into screen space.

### Low-poly models and content pack

`packages/client/src/lowpoly` is replacing the voxel renderer. The game already draws every character, uniform, weapon, piece of worn gear, creature and world object from it, built straight from code through `wardrobe.ts`, `bestiary/` and `props/`. The rest of this folder is a viewer for the full look: smooth-shaded low-poly models, painted textures and blended tile terrain, all stored in one binary content pack. It follows the way classic MMO caches organise content (indices of numbered groups, each with a CRC and a version) but the format and every model are our own. It still has no asset files: `packSamples` builds every model, texture recipe, terrain square, config record, skeleton and animation from code, packs them, and the viewer decodes everything back out of those bytes. Open `/lowpoly.html` while `npm run dev` runs. It has six views (`?view=` empty for the street, `bay`, `armoury`, `lineup`, `characters` or `textures`) and three moods (`?mood=` empty for night, `dusk` or `day`). The HD, textured and wireframe toggles are in the top bar. The armoury and characters views can also show all gear in one finish (`finish=mcorp`, `neon` or `blacksite`) in place of its tier colours. For still captures, `still=1` freezes time at `t` seconds, `anim=walk` makes every character walk in place, `rain=0` stops the rain, `focus=x,y,z`, `yaw`, `pitch` and `distance` place the camera, and `panel=0`, `bar=0` and `labels=0` hide the stats, the top bar and the labels. A page that embeds the viewer can put the same settings after `#` instead of `?`.

The samples are concepts for one look: containment and street technology in chunky low-poly shapes. Nothing in them is medieval or fantasy. Suits are hard modules over a dark undersuit, weapons are powered tools, and scenery is pale enamel panels, corrugated steel, hazard tape and neon lettering.

| File | Role |
| ---- | ---- |
| `bytes.ts`, `pack.ts` | Byte writer and reader (varints, zigzag, nibble and crumb packing, runs), CRC-32 and name hashes. A pack holds indices: models 0, textures 1, terrain 2, config 3, skeletons 4 and animations 5. Each index lists its group ids, name hashes, CRCs, versions, compression and sizes, and the group bodies follow. A body is deflated when that makes it smaller. `Pack.read` checks the CRC before inflating, and `changedGroups` compares two index tables, which is how a client would fetch only what changed. |
| `model.ts`, `codec.ts`, `colour.ts` | A model is a struct of arrays. Vertices are integers at 128 units per tile, each with a vertex group: the joint that moves it. Each triangle has a 16-bit HSL colour (6 hue, 4 saturation and 6 lightness bits), flags (flat, glow), a render priority, an opacity and an optional texture with its own mapping. The codec delta-codes vertices and stores only the channels a model uses. `recolour` swaps colours without copying geometry. |
| `builder.ts` | `ModelBuilder` turns shapes into faces: boxes, lathes, extrusions, facets and sheets. A sheet joins rows of hand-placed points into bands. It takes a painter per band and column, a joint per row or per point, and an optional lining for cloth that shows its inside. Rows run along an axis and their points run anticlockwise seen from its far end, which makes the sheet face outward. `mirror` builds the left half of a body and its reflection. |
| `textures.ts`, `materials.ts`, `meshing.ts` | A texture is a recipe (pattern, colour ramp, seed). It is painted on load into a colour sprite and a height sprite; the height drives HD relief and splat blending. `meshModel` builds the buffers and lifts each face by its priority, so a decal sits in front of the surface it is drawn on. Raised faces that meet are lifted together, so a decal does not split where it bends. Every face counts equally in a vertex normal, so a narrow trim bends the shading as much as the plate beside it. `poseMesh` skins on the CPU. `bakeFormShade` darkens the vertex colours of a character by how far each vertex turns away from a fixed light in its idle stance, so plates and folds read under any scene light. |
| `terrain.ts` | A terrain square stores predicted, delta-coded corner heights, a ground id and an overlay id per tile, and a tile shape. The shapes are full, half, diagonal, corner, chamfer, quarter and ell, each with a rotation, so roads and paving edge cleanly. Ground colours blend across corners. Objects are placed by id. |
| `config.ts` | Config records: grounds, overlays, objects (model or appearance, recolour, lights), body kits, gear and appearances. |
| `animation.ts` | A skeleton is a list of joints, each with a parent, a pivot and the vertex groups it moves. An animation is a list of keyframes; each keyframe gives every joint a YXZ rotation in 1/4096 turns and an offset. `sampleAnimation` interpolates the keyframes and chains each joint after its parent. |
| `frame.ts`, `body.ts` | The body. `frame.ts` holds one frame per physique: rows of points for the torso, arm and leg, with the joint pivots. `torsoRow`, `armRow` and `legRow` read a row at any height with padding, so kits and armour are cut from the same frame. Neighbouring kits end on the same seam points. `body.ts` builds the kits: hand-placed heads, five hair styles, a beard, shirts and jackets, short or long sleeves, hands, trousers and shoes. |
| `hardware.ts`, `cladding.ts` | The hard-surface kit. A `Panel` is a point on a surface with its right, up and outward directions. `hardware.ts` builds on panels: bevelled plates and slabs, pipes and sagging cables, barrels, hoops, louvres, decals and pixel stencils. `hull` closes a stack of convex rings. `cladding.ts` adds the suit materials (`SHELL`, `FRAME`, `PALE`, `METAL`, `CLOTH`) and fitted parts such as `mount`, `block`, `casing` and `hose`. |
| `plating.ts`, `bulwark.ts`, `skirmisher.ts`, `adept.ts`, `arsenal.ts`, `armour.ts` | Worn gear. `plating.ts` has the placeholder colours and the loops that wrap a body. The three line files hold the six worn pieces of each line: a breach suit, a street operator and a containment technician. `arsenal.ts` builds all eight weapons around the grip, with the pose each is held in. `armour.ts` lists every piece with its slot and the kit slots it hides. A piece is built once; its names and colours come from the item catalogue, so every material tier is a recolour of the same model, and so is every finish in `FINISHES`. |
| `streetwear.ts`, `features.ts`, `keepsakes.ts` | Clothing that is worn like gear but is not in the item catalogue (jackets, coats, vests, aprons, headgear, bags, trainers), the face marks and augments, and the one-off pieces: mantles, cloaks, masks, lanterns and collars. |
| `wardrobe.ts` | Dresses a game character: `attireFor` picks the kits, uniform, gear and weapon, recolours them and merges the body. |
| `signage.ts`, `scenery.ts`, `street.ts`, `bay.ts`, `armoury.ts` | Scenery. `signage.ts` draws stroke lettering and marks for signs. `scenery.ts` has the scenery colours (`HUE`, `NEON`), the painted finishes and shared fittings such as screens, hazard tape, fans, coolers and cables. The other three hold the models of the street, the containment bay and the weapon rack. |
| `props/` | The game's world objects. `kit.ts` has `prop` and the motions, `parts.ts` and `housing.ts` have shared fittings (beacons, tanks, roof units, windows, stairs), and one file each covers the street, the stalls, the clinic ward, the tram, the Stillwater works, the shops and the housing blocks of New Meridian, and the growth, roadsides, rooms, containment sites, quest finds, landmarks and spans of the Outer Reach. `outline.ts` measures a finished prop for its height, its glow and its far silhouette. `surfaces.ts` names the textures and `weld.ts` turns a mesh into the indexed geometry that chunks merge. |
| `places.ts`, `canopy.ts` | `places.ts` lays out the ground and the placements of each view. `canopy.ts` makes a sky mask from the street's roofs, so rain, puddles and streaks stop under cover. |
| `figure.ts`, `stance.ts`, `motions.ts` | `figure.ts` has the humanoid skeleton and `Figure`, which places feet and hands first and then bends the knees and elbows to meet them with a two-bone reach. That keeps feet on the ground and both hands on a hammer or rifle in every frame. `stance.ts` holds the idle, walk and run cycles per grip. `motions.ts` holds the ready stances, the twelve attacks, gathering and the collapse. |
| `pose.ts` | Turns an animation into a `Clip` of quaternion poses, samples and mixes poses, and writes the joint matrices. |
| `cast.ts`, `compose.ts` | An appearance lists its kits, colour swaps, gear, and idle and walk animations. `composeAppearance` recolours each kit no gear hides and each gear model, then merges them. `mergeModels` welds the open edges of parts that meet, so shading runs across a seam. |
| `samples.ts`, `content.ts`, `viewer.ts` | The sample content, the pack build and load, and the viewer page. |

To add a body kit, write its builder in `body.ts`, then give it a `KIT` id and a kit slot. To add armour, build it in its line's file and add a `GearPiece` to `armour.ts` with its motif, its slot and the kit slots it hides. Its name and form colours then come from the matching catalogue item. To add a weapon, add it to `ARSENAL` with its hold, give it a `GearPiece`, and hang it on the rack in `armoury.ts`. Build in the placeholder colours (`SLOT` for kits, `GEAR_COLOUR` for gear), which must stay distinct.

Spend triangles on the outline first: flat-shaded modules over a smooth dark undersuit, with dark gaps between them. A light trim round a plate reads as a knight's armour, so avoid it. Give each silhouette something uneven, such as one heavy shoulder, an antenna or a pack. Bevel only the large parts: a bevelled box costs 44 triangles and a plain one 10 to 12. Sink a flat part into a rounded limb rather than resting it on the surface, or its edges float. Keep glow to a few small accents. Coordinates snap to 1/128 of a tile (7.8 mm), so faces are drawn as small decals sized in whole units and lifted by priority, and a stencil on a suit needs cells of at least two units. A shirt hem and a waistband one unit apart can still land on the same step, so keep layered parts at least one unit apart. `test/lowpolyFormat.test.ts` and `test/lowpolyCharacters.test.ts` cover:

- Colour packing.
- Models, terrain, config, textures, skeletons and animations surviving their codecs.
- Outward winding, and no closed shape in a kit or gear model being inside out.
- Raised faces staying joined where they meet.
- Pack CRC checks and changed groups.
- Tile shapes from corners.
- Gear and street clothing hiding kits, recolouring, merging and seam welding.
- Feet on the ground and both hands on a two-handed weapon in every frame.
- The character budget: 1,300 triangles in plain clothes, 3,100 in full gear with a weapon.
- Gear names from the catalogue.
