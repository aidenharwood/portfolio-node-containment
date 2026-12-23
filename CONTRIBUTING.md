# Contributing (humans and AI agents)

## Ground rules

- **No code comments.** Make code self-explanatory with precise names, small functions and types. Context that names can't carry belongs in these docs.
- **TypeScript only erasable syntax.** The server runs `.ts` directly on Node 24, so there are no `enum`s, no `namespace`s and no constructor parameter properties. Imports use explicit `.ts` extensions.
- **Domain logic goes in `shared`, and stays pure.** No I/O, no `Date.now()`, no `Math.random()` unless injected. If the client and server both need a rule, it lives there.
- **Content is data.** Before writing engine code for a feature, check whether a new `Condition` or `GameEffect` variant would express it.
- **World changes follow `WORLD_DESIGN.md`.** It sets how districts are drawn, joined and populated, and `findWorldDesignIssues` enforces most of it.
- **Every change keeps these green:** `npm run typecheck` and `npm test`.
- `findContentIssues` (in `shared/src/content/contentIntegrity.ts`) validates every cross-reference in the content: item ids, quest steps, dialogue nodes, district placements, teleport destinations, and level layouts (`findLevelIssues`). The server refuses to boot if it reports anything, and the test suite runs it.

## Where things live

| I want to…                         | Go to                                               |
| ---------------------------------- | --------------------------------------------------- |
| Add or tune items                  | `shared/src/content/catalog/items.ts`               |
| Change the new-character kit       | `newCharacter.kit` in `shared/src/content/gameContent.ts` |
| Change how skills drive stats      | `shared/src/character/derivedStats.ts`             |
| Add an NPC                         | `shared/src/content/meridian/people.ts`, then stand it on the map in `scripts/meridian/` |
| Write dialogue                     | beside the quest or the person it belongs to, in `shared/src/content/meridian/` |
| Add an interactive object          | `shared/src/content/meridian/objects.ts`            |
| Write a quest                      | `shared/src/content/meridian/quests/*.ts`, then list it in `quests/index.ts` |
| Build or modify a district         | `scripts/meridian/*.ts`, then run `node scripts/meridian/write.ts` |
| Look at or edit a district or level | `npm run plan -- <district> [room]`, or `npm run dev`, open `/editor.html` and press Edit |
| Dress rooms with props             | `put` and `scatter` in `scripts/meridian/*.ts`, following the furnishing rules in `WORLD_DESIGN.md`; the props are in `shared/src/content/catalog/{cityKit,streetKit}.ts` and their models in `client/models/props/` |
| Say how a prop stands and where it belongs | the prop's `furnishing` profile and the homes in `shared/src/content/furnishingCatalogue.ts` and `content/meridian/fixtureKit.ts` |
| Add a level or a storey            | `shared/src/content/meridian/places.ts`             |
| Add a recipe, material or resource node | `shared/src/content/catalog/{items,nodes}.ts`  |
| Change a game rule                 | `shared/src/{character,gear,quests,rules}`          |
| Add a client→server command        | `shared/src/protocol/clientMessages.ts` → `server/src/gameplay/gameplay.ts` |
| Give a prop its own look | a `prop(…)` design in `client/models/props/`; `props.test.ts` checks its footing, size and triangle budget, and that a model made to hang on a wall does not stand in the open |
| Change how something looks         | `client/models/*` for models, `client/src/render/world` for levels. Open `/cache.html` to see any model on its own |
| Give somebody the developer tools  | `developers.txt` beside the database, see the [README](README.md#developer-sandbox) |
| Change the developer tools         | `server/src/sandbox/*` for what they do, `client/src/dev/*` for the panel |
| Change the HUD                     | `client/src/hud/*`, `client/src/styles/hud.css`     |

## Progression rule

Characters differ only in how they look. There are no classes, origins or attributes. Every new operative gets the same skills (all level 1) and the same standard kit. Anything that behaves like a stat (combat, resistances, research output) must be derived from **trainable skills** plus equipped gear, in `deriveCombatProfile`. Gear can only be gated by skill levels (`requirements.skills`).

## Recipes

### Add an equippable item

1. Append an `ItemDefinition` to `ITEMS` with an `equipment` block: `slot`, `stats`, optional `requirements`, and a `visual`.
2. `icon` decides both the inventory sprite and how the item looks when worn. It must be one of the shapes `EQUIPMENT_SHAPES` lists for the item's slot (`shared/src/gear/slots.ts`); `npm test` enforces this. `visual` sets the colours, the line (`motif`) and the tier's shape (`form`).
3. For a new shape, add it to `EQUIPMENT_SHAPES` and give it a model: six forms registered with `inEveryForm` in `client/models/body/armour.ts`, or a one-off in `client/models/body/uniques/` keyed by the item's id. The inventory picture is taken of that same model. `wardrobe.test.ts` fails when a wearable item does not show. Something nobody wears needs a shape in `client/models/items.ts`.
4. Ladder gear made in `catalog/items.ts` gets its tier's `form` automatically. Every form needs a shape of its own that is louder than the tier below it: follow the table in [ARCHITECTURE.md](ARCHITECTURE.md#gear-on-the-character-model), change the outline and not only the surface, and keep it under `PLAYER_SCALE.tallest`. `wardrobe.test.ts` fails when one piece is a recolour of another.
5. Give it a recipe. See "Add a craftable item".

### Add a craftable item

**Rule: every piece of gear and every consumable is craftable, from materials found in the city.** The one exception is unique drops (see below). `npm test` enforces it.

1. Add the item.
2. Add a recipe in `content/catalog/items.ts`:
   - gear goes on the `fabricator`; medicine goes on the `synthesiser`;
   - its level must be at least the item's highest equip requirement.
3. Make sure every ingredient can be sourced, either refined on the `refinery` or gathered raw. A raw source is a resource node or a creature drop placed in a district.
4. For new raw stock, add a node in `content/catalog/nodes.ts` and place it in a hostile area. Give its model a design in `client/models/props/`.

### Add a unique drop

Unique gear is never crafted. It only comes from the loot of a boss or a select regular creature, and the tooltip labels it "unique".

1. Add it to `content/catalog/uniques.ts` with `drop(...)`, which sets `unique: true`, and build its own model in `client/models/body/uniques/`, keyed by its id. Rarity says how hard it is to get and what it is worth, not how good it looks: a standard drop can be the strangest thing in the game.
2. Add a loot entry to one or more creatures that are placed in a district. Pick the chance by rarity: about 10–15% for a boss's `restricted` or `classified` drop, 3–6% for a boss's `anomalous` drop, 2% from an elite and 1–2% from regular creatures. A containable creature may also roll its unique in its containment loot, at no more than twice its kill chance.
3. `findCraftingIssues` rejects a unique item that has a recipe, that no placed creature drops, that a creature always drops (chance 1), or whose equip requirement is above the level of every creature that drops it.

### Add a quest

1. Create `content/meridian/quests/myQuest.ts` that exports a `QuestDefinition` and its dialogues. Give it steps with objectives, `rewards` (effects) and a readable `rewardSummary`.
2. List it in `MERIDIAN_QUESTS` and in a questline in `content/meridian/quests/index.ts`.
3. Start it from a dialogue option or node effect, `{ type: 'startQuest', questId }`, and set `offeredBy` so the NPC shows a "!" marker. If the offer should wait for earlier quests, list them in `offerRequires` and gate the dialogue option with matching `questCompleted` conditions. The client only sees the quest log, so the marker cannot follow flags.
4. For "hand over X" steps, use a `signal` objective with `npcId`. A dialogue option then gives the item and raises the signal: `takeItem` + `emitSignal`.
5. Gate objects and dialogue with `questActive` conditions using `stepId`.
6. Add an integration test in `server/test` that uses `createHarness()`. `meridian.test.ts` is a full example.

### Orient an object

Object models face south (+y on the map) by default. Wall-mounted or doorway objects on an east, west or north wall need `facing` on their `ObjectPlacement`, for example `facing: 'east'` for a bulkhead on a west wall. Wide doorways are two adjacent placements of the same object, like the two leaves of a double gate.

### Add a district

Read `WORLD_DESIGN.md` first: it holds the rules, and `findContentIssues` enforces most of them. A district is drawn in code, written out as a JSON layout, and becomes part of the world when a level places it.

1. Add a file to `scripts/meridian/` that draws it with `drawing(id, width, height)`: `paint` the ground, `put` and `scatter` the objects, stand each `person` and `enemy`, and name every `area` with its theme and whether it is safe. `finish` takes its name, light and anchors. `floodline.ts` is a full example. Add the district to `layouts.ts`.
2. Run `node scripts/meridian/write.ts`. It writes every layout and their index. Never edit a layout file by hand: `layoutGeneration.test.ts` fails when one differs from the generator.
3. Add its id to `content/meridian/places.ts`, load it in `districts.ts`, and place it on a level. Levels are plain data: districts with an `origin`, a spawn and a capacity.
4. Connect it. Open exits are at least nine tiles wide and meet a neighbour's floor, and a district on a level with others has two ways in unless it is a deliberate `deadEnd`. A door, bridge or gate is a narrow exit marked `gate`. Across levels, use an object whose interaction has conditions and a `teleport` effect, with the landing read from the destination's `anchors`.
5. Look at it: `npm run plan -- <district>` in a terminal, or `npm run dev` and open `/editor.html?district=<district>` for the plan, the 3D view and its issues. Then run `npm test`.

### Add a storey

1. Draw the storey as a district the same size as the one under it, with everything outside the building left empty. It draws its own walls, so close every edge with a wall, a `barrier` or a `fence`.
2. Put the same climb on the same tile on both floors: `stairs-up` below and `stairs-down` above, `stairs` between, or a `lift-<n>-of-<stops>`.
3. Add the level with `storeyOver(NEW_MERIDIAN, { index, districts, spawn })` in `content/meridian/places.ts`.
4. Run `npm test`. `findStoreyIssues` checks that the floor is held up, that no edge is open and that every climb leads back.

### Add a tram station

1. Paint a two-tile-wide bed of track through a room called `tram-terminal` and on out of it at both ends, joined to the line's track. Wall the room in, with its own doors. Place exactly one `tram-car` assembly on the track.
2. Add a `TramStationDefinition` to `stationsOf` in `content/meridian/transit.ts`, with its platform read from the district's `anchors`, and add the station to a line.
3. Run `npm test`. `findTramIssues` and `findTerminalIssues` check the area, the platform, the car and its track, and the line.

### Add a multi-tile object or bridge

1. Add one world object per distinct piece (as in `content/catalog/transit.ts`), each with its own `WorldObjectModel`. Pieces people walk on need `deck: true` and `blocksMovement: false`.
2. Give each model a design in `client/models/props/`. Make the edges match the neighbouring pieces.
3. Add an `AssemblyDefinition` beside them: a `layout` grid, a `pieces` legend (with `turns` for rotated reuse), and a `stretchRow` if it should fit spans of any length.
4. Place it with a district's `assemblies` list. Use `facing` to turn it and `span` to stretch it.
5. Run `npm test`. `findAssemblyIssues` checks the definition and every placement.

### Add a creature

Creatures are passive by default. Set `aggressive: true` only for creatures that should hunt players. They automatically ignore players more than `AGGRESSION_LEVEL_GAP` combat levels above them.

1. Add a `CreatureDefinition` to `content/meridian/creatures.ts`: level, integrity, defence, an attack profile, aggro and leash radii, respawn ticks and a loot table.
2. Stand it on the map with `enemy` in `scripts/meridian/`. Use `recovery` on dangerous districts so incapacitated players wake somewhere safe: the Spill and C4 recover on Exchange Square, Floodline and W1 at Block 12.
3. Give it a look: add a `CreatureModel` id, a design in `client/models/bestiary/` and its line in `bestiary/index.ts`. `creature({ bones, height, build, act })` takes the parts for each bone and one function that poses them for idling, moving, striking, flinching and dying. Run `bestiary.test.ts` to check the result.
4. Reference it from quests with a `defeat` objective. `findContentIssues` validates creature ids, placements and loot items.

### Add a weapon or consumable

- **Weapon:** add `weapon: { kind, range, speedTicks }` under `equipment`, with an `icon` equal to `kind`. The kind decides style, grip, animation and projectile (see `WEAPON_KIND_INFO`). Melee rating comes from Power and Close Quarters, ranged from Accuracy and Marksmanship. Match a new weapon's damage per tick to the other weapons of its tier; a new kind needs an entry in `WEAPON_KIND_INFO`, a shape in `EQUIPMENT_SHAPES.primary`, a model for every form in `client/models/body/arsenal/` and a `tip` in `ARSENAL` (`client/models/body/arsenal.ts`), a family in `FAMILY_OF` (`client/src/lowpoly/handling.ts`) and, for a new motion, keyframes in `ATTACK_KEYS` (`client/models/body/motions.ts`).
- **Consumable:** add `consumable: { verb, heal }`. The inventory shows the verb as the item's default action.

### Add a shop or stock

Add a `ShopDefinition` to `content/meridian/shops.ts` (listings, which item categories it buys, and its sell rate). Then either set `shopId` on the NPC, which adds a right-click "Trade" option, or add an `openShop` effect to a dialogue option.

### Add a contract

Add an entry to `CONTRACTS` in `content/contracts.ts` with `daily(...)` or `weekly(...)`: a short id, a name and brief, a tier, `requires` conditions that keep it off boards until the player can reach the district, and an objective built with `defeat`, `contain`, `gather` or `craft`. Rewards come from the cadence and tier. Run `npm test`; `findContractIssues` rejects unknown or unplaced targets and a pool that cannot fill a new player's board.

### Balancing

`packages/shared/test/pacing.test.ts` and `pacingModel.ts` work out how long each skill takes from the shipped numbers, with creatures made by the creature kit alone: 20 to 30 hours of fighting to the last material tier, and 14 to 26 hours for containment and each profession. Keep those bands when you tune creatures, XP rewards or gear.

Pacing: `experienceForLevel` (`shared/src/character/skills.ts`) is `12n² + 18n` with `n = level − 1`, capped at `SKILL_LEVEL_CAP` 200: level 10 costs 1,134 XP, 58 costs 40,014, 99 costs 117,012 and 200 costs 478,794. One level step is `experienceStepAt(level)`, `24·level + 6`. Every experience source is sized against that step, and experience is kept to one decimal place (`roundExperience`), so a node can pay 0.9 XP. Creatures built with `beast()` pay `killExperience(level, integrity)` (`content/catalog/creatureKit.ts`): with the 0.1 style XP per point of damage (`STYLE_EXPERIENCE_PER_DAMAGE` in `combat/combatMath.ts`), an on-level kill of standard integrity is worth `1/KILLS_PER_LEVEL` (1/35) of a level step, scaled by integrity. Fortitude earns half of all of it (0.05 per damage plus half of each defeat's reward). `killValue(creature)` is a kill's full style XP, and first studies (`FIRST_STUDY_KILL_SHARE`, 5 kills) and repeat studies (`REPEAT_STUDY_SHARE` of that, at most one every `REPEAT_STUDY_COOLDOWN_TICKS`, 30 seconds) are priced from it. Containment XP is integrity × required level^1.5 × `CONTAINMENT_EXPERIENCE_SCALE` × a class factor (Safe 1, Euclid 1.4, Keter 2), so each new containment tier out-pays the ones below it. Gathering nodes pay about 0.9 XP at level 1 and 4–5 at level 50, and recipes pay for the time it takes to gather and refine their inputs. Past level 28, `beast()` adds a threat term for each level over 28: +5 accuracy for melee creatures (+2.5 ranged, +1.5 psionic), +2 defence and +2 integrity. A creature can pin `accuracy` or `defence`. Out of combat, players regenerate 5% of their maximum integrity every 20 ticks (`shared/src/combat/regeneration.ts`). `test/pacing.test.ts` replays all of this through the scripted model in `test/pacingModel.ts` and pins the targets: one combat style reaches level 58 in 20–30 hours of fighting and keeps climbing more slowly after, each gathering, crafting and containment skill reaches its last unlock in 14–26 hours, repeat study stays near the best trace, a newer containment tier out-pays every older one of the same or a safer class, all quests together pay no more than a third of the way to each skill's last content, and no quest or offer level gate is already met by quest experience alone. Bulwark plate is gated on Close Quarters; Fortitude supplies integrity and guard. Every armour line is a guard: at least two non-boss creatures guard as each of bulwark, skirmisher and warden, set with `guard` on `beast()`. A guard raises the creature's defence by 15% against every style but the one that beats its line (ranged beats warden, melee beats skirmisher, psionic beats bulwark), where it falls by 20% and Study can cut it by a further 30%; warden guards do not toughen melee. Ranged attackers are where skirmisher armour pays: its Deflection is the full base value against plate's 40%. The balance file checks these rules.


Quest experience is flat. A quest's XP comes from `questPay(skill, level, weight)` (`content/catalog/questPay.ts`): the level step at its recommended level, times `QUEST_PAY_SHARE` (0.18), times a weight of 1 to 4, rounded to 10. A weight of 2 is a bit over a third of a level. Literal `grantExperience` amounts in quests stay in the same range.

A story gate is a `reach` objective (a skill level, combat level or quest points) on the chapter's first step, not a condition on an NPC's offer. If you insert a step before existing ones in a shipped quest, set `stepsAddedBeforeStepIds` so saves written before `QuestProgress.stepId` existed move with it.

The material ladder runs Scrap (1), Ferro (10), Plasteel (20), Duralloy (30), Sinter (40) and Vault Glass (50). Each rung has three components: a plating refined from salvage (Scrap Plating to Vault Glass Plating) for weapons and bulwark armour, a fibre for skirmisher and warden armour (rags, Ballistic Cloth, Synth-weave, Tide Polymer, Red Mesh, Bloom Silk) and a raw trace for psionic gear. Field kits (Overdrive, Optics and Tuning) add a fitting per tier: copper wire, an Induction Coil, a Servo, a Gyro Stabiliser, then cell mesh and hull rivets. Shoulders, eyewear, off-hands, lanterns and five of the weapon kinds unlock two to eight levels into a rung, so the last of the ladder arrives at 58. Ladder ids are built from the tier and the noun (`ladderWeaponId`, `ladderArmourId` in `content/catalog/items.ts`); renaming one adds the old id to `RENAMED_WARD_ITEMS`, which moves it in saved characters and open market orders. Quests can declare a `recommendedLevel`; the journal shows it next to the player's own level.

### Add a new effect or condition

1. Extend the union in `shared/src/rules/effects.ts` or `conditions.ts`.
2. Handle it in `server/src/gameplay/effectRunner.ts` or in `isConditionMet`. TypeScript's exhaustive `switch` will point at every place that needs updating.
3. If it references content ids, teach `findContentIssues` to validate them.

## Testing

- `packages/shared/test` holds pure rule tests.
- `packages/server/test` holds auth and persistence tests against in-memory SQLite, plus gameplay integration tests through `test/support/testHarness.ts`. The harness drives a real `Gameplay` instance with a recording sink and a deterministic RNG.
- Engine tests run against the fixture world (`@containment/shared/fixtures`), never against the shipped content, so changing the world never breaks an engine test. Add to the fixture when a test needs something it lacks. Tests that read the shipped content say so in their names, such as `shippedContent.test.ts`, `layoutGeneration.test.ts` and `meridian.test.ts`.
