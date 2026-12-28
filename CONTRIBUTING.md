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
| Add a passer-by, or change what the crowd does | `shared/src/content/meridian/crowd.ts` for who they are, `scripts/meridian/*Crowd.ts` for where they go. See [Add people to the crowd](#add-people-to-the-crowd) |
| Write dialogue                     | beside the quest or the person it belongs to, in `shared/src/content/meridian/` |
| Add an interactive object          | `shared/src/content/meridian/objects.ts`            |
| Write a quest                      | `shared/src/content/meridian/quests/*.ts`, then list it in `quests/index.ts` |
| Build or modify a district         | `scripts/meridian/*.ts`, then run `node scripts/meridian/write.ts` |
| Look at or edit a district or level | `npm run plan -- <district> [room]`, or `npm run dev`, open `/editor.html` and press Edit |
| Dress rooms with props             | `put` and `scatter` in `scripts/meridian/*.ts`, following the furnishing rules in `WORLD_DESIGN.md`; the props are in `shared/src/content/catalog/{cityKit,streetKit}.ts` and their models in `client/models/props/` |
| Say how a prop stands and where it belongs | the prop's `furnishing` profile and the homes in `shared/src/content/furnishingCatalogue.ts` and `content/meridian/fixtureKit.ts` |
| Add a level or a storey            | `shared/src/content/meridian/places.ts`             |
| Add a recipe, material or resource node | `shared/src/content/catalog/{items,nodes}.ts`  |
| Add or tune a psionic charge       | `shared/src/content/catalog/charges.ts`. See [Add or tune a charge](#add-or-tune-a-charge) |
| Add or tune a psionic notice       | `shared/src/content/catalog/notices.ts`, with its rules in `shared/src/psionics`. See [Add a notice](#add-a-notice) |
| Change a game rule                 | `shared/src/{character,gear,quests,rules}`          |
| Add a client→server command        | `shared/src/protocol/clientMessages.ts` → `server/src/gameplay/gameplay.ts` |
| Give a prop its own look | a `prop(…)` design in `client/models/props/`; `props.test.ts` checks its footing, size and triangle budget, and that a model made to hang on a wall does not stand in the open |
| Change how something looks         | `client/models/*` for models, `client/src/render/world` for levels. Open `/cache.html` to see any model on its own |
| Give somebody the developer tools  | `developers.txt` beside the database, see the [README](README.md#developer-sandbox) |
| Change the developer tools         | `server/src/sandbox/*` for what they do, `client/src/dev/*` for the panel |
| Change the HUD                     | `client/src/hud/*`, `client/src/styles/hud.css`     |

## Progression rule

Characters differ only in how they look. There are no classes, origins or attributes. Every new operative gets the same skills (all level 1) and the same standard kit. Anything that behaves like a stat (ratings, defences) must be derived from **trainable skills** plus equipped gear, in `deriveCombatProfile`. Gear can only be gated by skill levels (`requirements.skills`).

## Recipes

### Add an equippable item

1. Append an `ItemDefinition` to `ITEMS` with an `equipment` block: `slot`, `stats`, optional `requirements`, and a `visual`.
2. `icon` decides both the inventory sprite and how the item looks when worn. It must be one of the shapes `EQUIPMENT_SHAPES` lists for the item's slot (`shared/src/gear/slots.ts`); `npm test` enforces this. `visual` only sets the colours.
3. For a new shape, add it to `EQUIPMENT_SHAPES` and make sure `client/src/lowpoly/wardrobe.ts` can draw it worn: by motif and slot, or with an entry in `ONE_OFFS`. The inventory picture is taken of that same model. `wardrobe.test.ts` fails when a wearable item does not show. Something nobody wears needs a shape in `client/models/items.ts`.
4. Ladder gear made in `catalog/items.ts` gets its tier's `form` automatically. A new body shape or weapon kind also needs a model in `client/models/body/armour.ts`, and must pass `items.test.ts`, which fails when two tiers look the same.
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

1. Add it to `content/catalog/uniques.ts` with `unique(...)`, which sets `unique: true`.
2. Add a loot entry to one or more creatures that are placed in a district. Pick the chance by rarity: about 10–15% for a boss's `restricted` or `classified` drop, 3–6% for a boss's `anomalous` drop, 2% from an elite and 1–2% from regular creatures.
3. `findCraftingIssues` rejects a unique item that has a recipe, that no placed creature drops and no quest gives, that a creature always drops (chance 1), or whose equip requirement is above the level of every creature that drops it.

### Add a quest

Read [QUESTS.md](QUESTS.md) first. It holds the rules, the tiers, the locks and the whole list.

1. Create `content/meridian/quests/myQuest.ts` that exports a `QuestDefinition` and its dialogues. `questKit.ts` has the pieces: `step`, `talkTo`, `use`, `fetch`, `beat` and `handTo` for steps, and `tell`, `ask`, `trial` and `afterwards` for people.
2. List both in `content/meridian/quests/index.ts`, in the group the quest belongs to.
3. Set `offeredBy`, a `tier` and, for a fight, a `recommendedLevel`. Gate the offer with `offerRequires` for quests and with `conditions` and a `notReady` line on the offer for skills, combat and quest points. The journal reads all of them.
4. For "hand over X" steps, use `handTo` with a `hand` or an `ask` whose answer lists its `goods`. The goods are taken as the answer is given.
5. Gate quest objects with `during(verb, questId, stepId, otherwise)`. Never make one work only once.
6. Put quest items in `questItems.ts`. A creature's quest drop falls only for people whose quest wants it.
7. To open a place, set a flag from `flags.ts` and add a lock to `locks.ts`.
8. Run `questRuns.test.ts`, which plays the new quest along with the others.

### Orient an object

Object models face south (+y on the map) by default. Wall-mounted or doorway objects on an east, west or north wall need `facing` on their `ObjectPlacement`, for example `facing: 'east'` for a bulkhead on a west wall. Wide doorways are two adjacent placements of the same object, like the two leaves of a double gate.

### Add people to the crowd

1. Pick somebody from `content/meridian/crowd.ts`, or add a kind of passer-by there: a name, a uniform, an `examine` line, a few `greetings` and three looks.
2. Give them a round in the district's crowd file in `scripts/meridian/`. `circuit` sends a cast round a list of corners, evenly spaced and never stopping; `cityCircuit` does the same across districts in level coordinates; `round` moves one person between a few places where they stay a while; `post` keeps one person busy in one place; `pair` stands two people talking. A stop on a round is `via(x, y)` to pass, `wait(x, y, facing)` to stand or `busy(activity, x, y, facing)` to do something. Coordinates are the district's own.
   Corners of a circuit are in line with each other. Pick lanes with nothing standing in them, or people weave: on the bridges only the middle row is clear of lamps.
3. A seat belongs to one person, so use it in one `post` or one `round` only.
4. Run `node scripts/meridian/write.ts`, then `npm test`. `findRoutineIssues` names any stop that does not work, and `shippedCrowd.test.ts` walks everybody round.
5. For a new activity, add it to `NPC_ACTIVITIES`, pose it in `client/models/body/pastimes.ts` and say in `routineIntegrity.ts` what it needs.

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
4. Keep every style of attack in every stretch of levels: each line of armour guards against one of them, and a line nothing attacks is worth nothing. `specialistGear.test.ts` checks it.
5. Reference it from quests with a `defeat` objective. `findContentIssues` validates creature ids, placements and loot items.

### Add a weapon or consumable

- **Weapon:** add `weapon: { kind, range, speedTicks }` under `equipment`, with an `icon` equal to `kind`. The kind decides style, grip, animation and projectile (see `WEAPON_KIND_INFO`). Melee rating comes from Power and Close Quarters, ranged from Accuracy and Marksmanship. Match a new weapon's damage per tick to the other weapons of its tier; a new kind needs an entry in `WEAPON_KIND_INFO`, a shape in `EQUIPMENT_SHAPES.primary`, a model and a `tip` in `ARSENAL` (`client/models/body/arsenal.ts`), a family in `FAMILY_OF` (`client/src/lowpoly/handling.ts`) and, for a new motion, keyframes in `ATTACK_KEYS` (`client/models/body/motions.ts`).
- **Consumable:** add `consumable: { verb, heal }`. The inventory shows the verb as the item's default action.

### Add or tune a charge

Charges are Psionics' combat spells. An operative presses one, and every attack with a psionic weapon fires it until they stop or run out of trace. Charges are data in `content/catalog/charges.ts`, with their rules in `shared/src/psionics/charges.ts`.

- **The weapon decides how often, the charge decides how hard.** A psionic weapon's Focus only adds to its rating, which is accuracy. The hardest hit comes from the Psionics level plus the `force` of whatever is fired (`psionicMaxHit`).
- **Every psionic weapon has a charge built in** (`weapon.charge`), free to fire. The crafted ones carry a weak Verbal Warning. A unique can carry a strong one with an `effect`, and `takesCharges` says whether it can fire the tab's charges as well. `findChargeIssues` reports a psionic weapon without one.
- **Three kinds, three jobs.** The Psi Focus is one-handed and burns half the trace, the Resonator hits hardest and the Antenna reaches furthest.
- **Trace sets the strength.** `TRACE_GRADES` gives each trace a `force` for damage and a `power` for effects. A charge scales them with `damageScale` and with `feeScale`, `healScale` or `cutScale`.
- **One trace is `TRACE_UNITS` of fuel.** A one-handed conduit uses one unit an attack and a two-handed one uses two, so trace lasts twice as long in a Psi Focus.
- **A unique must be worth finding without replacing trace.** `charges.test.ts` checks that each one beats a plain weapon of its level by at least 15%, and that one with an effect stays behind a Citation in the best trace.
- **Keep Citation the plain choice.** The other charges give up damage for their effect. `charges.test.ts` holds Citation level with melee in the twenties and at most about a quarter ahead later on, and checks that gathering the trace takes less time than the fight.
- **A new kind** needs an entry in `ChargeDefinition`, its effect in `strikeWithCharge` (`combatController.ts`), an icon in `client/src/hud/noticeIcons.ts`, a line in `chargeEffect` and an impact in `chargeImpact` (`gameRenderer.ts`).

### Add a notice

Notices are what Psionics does outside a plain attack: paperwork, written in trace, that the city has to obey. They are data in `content/catalog/notices.ts`, and there are nine kinds.

| Kind | What it does | Rules worth knowing |
| ---- | ------------ | ------------------- |
| `stay` | Holds a creature on its tile for `holdTicks` | It can still attack anybody in reach. Then it cannot be held again for `immuneTicks`. Anything with an `encounter` ignores it |
| `address` | Takes an operative to a place they registered | Only safe places at street level can be registered. It needs a few seconds out of combat, and a hit spoils it. Place locks still apply |
| `rush` | Refines up to `batch` of one recipe with no station | It pays the recipe's own experience as well |
| `repossession` | Pulls something on the ground into the inventory from `range` tiles away | It needs a clear line of sight, and it never takes what is reserved for somebody else |
| `downgrade` | Cuts a creature's defence by `defenceCut` for `holdTicks` | It helps everybody who hits the creature, and it works on bosses |
| `unlisted` | Creatures do not notice an operative for `holdTicks` | It ends at the first blow or notice. Anything with an `encounter` still notices. It is not saved, so signing out ends it |
| `amendment` | Swaps an item for its amended version, which carries the clause its slot names in `clauses` | Every item in a named slot gets an amended version on its own (`amendedItems`). A `reply` clause returns damage but never finishes anything off; a `copy` clause sometimes keeps the trace |
| `liability` | Passes a `share` of the server's damage on to `parties` creatures within `radius` | Everybody it bills may attack back at once, even where only one creature may fight an operative. It leaves other people's fights alone |
| `final` | One hit that cannot miss, on a creature at or below `threshold` of its integrity | Once per creature until it respawns or goes home. It refuses a creature a quest wants alive |

1. Give it a level, a `cost` in trace of a tier the level can gather, and an `experience` that trains slower than fighting does. `notices.test.ts` checks the last one.
2. For a new kind, extend `NoticeDefinition`, handle it in `server/src/gameplay/noticeController.ts` and give it controls in `client/src/hud/tabs/psionicsTab.ts`. One served on a creature is enforced in `combatController.ts` instead, and needs an entry in `CREATURE_NOTICE_MARKS` and a look in `client/src/render/noticeMarks.ts`. Every kind needs an icon in `client/src/hud/noticeIcons.ts` and a line in `effectOf`. `findNoticeIssues` allows one notice of each kind.
3. The skill guide and the level-up message list it on their own.

### Add a shop or stock

Add a `ShopDefinition` to `content/meridian/shops.ts` (listings, which item categories it buys, and its sell rate). Then either set `shopId` on the NPC, which adds a right-click "Trade" option, or add an `openShop` effect to a dialogue option.

### Balancing

Every skill caps at `SKILL_LEVEL_CAP` 100. The first level takes **about a minute of steady play and the last about an hour**, which comes to ten to twelve hours a skill, half of them after level 90. `packages/shared/test/pacingModel.ts` works out how long each skill takes from the shipped world, and `pacing.test.ts` holds it to those bands. Keep them when you tune creatures, XP rewards or gear. The model tries every outfit an operative could craft at each level (`outfitsFor`), so new craftable gear counts by itself. `specialistGear.test.ts` holds the gear to each other: both armour sets of a style must be worth wearing, every weapon must earn at least 83% of the best of its style against what lives in the city, and a unique must beat a plain weapon of its kind by about 15%.

"Steady play" is four fifths of what a tireless player would earn. `packages/server/test/trainingPace.test.ts` checks that against the real server, by gathering and fighting on the shipped map for fifteen minutes of game time. If it fails, the model's `*_PRACTICAL` factors no longer match the game: fix those before you tune any XP.

Pacing: one level step is `experienceStepAt(level)` (`shared/src/character/skills.ts`), `130 + 10·level + 39,500·2^((level − 99)/6)`, the same shape as RuneScape's curve: a steady part that keeps the first 60 levels at a minute or two each, and a part that doubles every 6 levels and rules the rest. Level 2 costs 140 XP, 10 costs 1,622, 50 costs 19,715, 75 costs 57,488, 90 costs 165,609 and 100 costs 424,366. Every experience source is sized against that step. If you change the curve, raise `SKILL_CURVE` (`shared/src/character/retiredSkillCurve.ts`) and convert from the curve before it, as `skillsOnCurrentCurve` does on load, so that saved operatives keep their levels.

Creatures built with `beast()` pay `killExperience(level, integrity)` (`content/catalog/creatureKit.ts`): with 1 style XP per point of damage (`STYLE_EXPERIENCE_PER_DAMAGE` in `combat/combatMath.ts`), a kill of standard integrity is worth `killWorth(level)`, `45 + 6.8·level` in all, scaled by integrity. That is between a third and two thirds of a level step for a creature of your own level. Fortitude earns half of all of it, so it stands at 92 when the first style reaches 100, and reaches 100 with the second. Gathering nodes pay 9 XP at level 1 and 42–48 at level 50. Recipes pay for the time it takes to gather and refine their inputs, less the XP those inputs already paid in the same skill, and never more than one level at the level they unlock. Past level 28, `beast()` adds a threat term for each level over 28: +5 accuracy for melee creatures (+2.5 ranged, +1.5 psionic), +2 defence and +2 integrity. A creature can pin `accuracy` or `defence`. Out of combat, players regenerate 5% of their maximum integrity every 20 ticks (`shared/src/combat/regeneration.ts`). `test/pacing.test.ts` also checks that all quests together pay no more than a third of the way to each skill's last content, and that no quest or offer level gate is already met by quest experience alone. Bulwark plate is gated on Close Quarters; Fortitude supplies integrity and guard. Every armour line is a guard: at least two non-boss creatures guard as each of bulwark, skirmisher and warden, set with `guard` on `beast()`. A guard raises the creature's defence by 15% against every style but the one that beats its line (ranged beats warden, melee beats skirmisher, psionic beats bulwark), where it falls by 20%; warden guards do not toughen melee. Ranged attackers are where skirmisher armour pays: its Deflection is the full base value against plate's 40%. The balance file checks these rules.


Quest experience is flat. A quest's XP comes from `questPay(skill, level, weight)` (`content/catalog/questPay.ts`): the level step at its recommended level, times `QUEST_PAY_SHARE` (1), times a weight of 1 to 4, rounded to 10. A weight of 2 is two whole levels. Literal `grantExperience` amounts in quests stay in the same range.

A story gate is a `reach` objective (a skill level, combat level or quest points) on the chapter's first step, not a condition on an NPC's offer. If you insert a step before existing ones in a shipped quest, set `stepsAddedBeforeStepIds` so saves written before `QuestProgress.stepId` existed move with it.

The material ladder runs Scrap (1), Ferro (10), Plasteel (20), Duralloy (30), Sinter (40) and Vault Glass (50). Each rung has three components: a plating refined from salvage (Scrap Plating to Vault Glass Plating) for weapons and bulwark armour, a fibre for skirmisher and warden armour (rags, Ballistic Cloth, Synth-weave, Tide Polymer, Red Mesh, Bloom Silk) and a raw trace for psionic gear. Field kits (Overdrive for Close Quarters, Optics for Marksmanship and Tuning for Psionics) add a fitting per tier: copper wire, an Induction Coil, a Servo, a Gyro Stabiliser, then cell mesh and hull rivets. The second armour sets, off-hands, eyewear and implants for melee and ranged are in `content/catalog/specialistGear.ts`, on the same rungs. Ladder ids are built from the tier and the noun (`ladderWeaponId`, `ladderArmourId` in `content/catalog/items.ts`, `cutArmourId` in `specialistGear.ts`); renaming one adds the old id to `RENAMED_WARD_ITEMS`, which moves it in saved characters and open market orders. Quests can declare a `recommendedLevel`; the journal shows it next to the player's own level.

### Add a new effect or condition

1. Extend the union in `shared/src/rules/effects.ts` or `conditions.ts`.
2. Handle it in `server/src/gameplay/effectRunner.ts` or in `isConditionMet`. TypeScript's exhaustive `switch` will point at every place that needs updating.
3. If it references content ids, teach `findContentIssues` to validate them.

## Testing

- `packages/shared/test` holds pure rule tests.
- `packages/server/test` holds auth and persistence tests against in-memory SQLite, plus gameplay integration tests through `test/support/testHarness.ts`. The harness drives a real `Gameplay` instance with a recording sink and a deterministic RNG.
- Engine tests run against the fixture world (`@containment/shared/fixtures`), never against the shipped content, so changing the world never breaks an engine test. Add to the fixture when a test needs something it lacks. Tests that read the shipped content say so in their names, such as `shippedContent.test.ts`, `layoutGeneration.test.ts` and `meridian.test.ts`.
