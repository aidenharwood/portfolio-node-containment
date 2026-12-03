# Handoff: story flow and world coherence

Written 2026-12-01. Picks up `2026-12-01-object-workers.md` after `3cc0ace`. The owner asked for world coherence and gameplay flow. Every quest step was dumped with its journal, its target and where the target stands, and checked against the map. The performance items of the previous handoff were not touched and still stand.

## What changed

- **The story leads on between acts.** Four acts ended with nothing tracked. The tracker and route now lead to whoever offers the next main quest, and name that lead under a side quest (`storyLead`).
- **Item objectives point where the text does.** "Recover fittings from the crawlers" in Halcyon led to Harrow's scrap nodes, rag bundles to shops, the training wisp's dust to trace nodes. `obtainItem` takes `from`: the creatures that carry it.
- **The map** no longer outlines shops for something to equip or use that is already held.
- **Mr Brightly can be ended or contained** (`either` and `outcomes` on a step, flags `brightly:ended` and `brightly:contained`), and Mercer reports on what was done. This closes that item of `2026-11-22-the-span.md`.
- **Directions.** Seven places in quest text and dialogue pointed the wrong way (Site Orchard, the Tithe Barns, the scarecoats, the Lens, Ballast Strand, Vigil Fields, White Noise). A test now checks the "X, south of Y" form in journals; dialogue is not checked.
- **People stand where the story puts them.** Sola in the Glasshouse, Marek in Hallam's Breakers, Nell Okafor in Mags' Post, Yusuf in the Choir House, Brandt by the yard gate, Okonkwo's returns board in the Commons Stores. Regenerating shuffled some stalls and growth in those squares.

## Looked at

In the live game on the real GPU: Brandt, the Stores, the Glasshouse, the Breakers and the Choir House; the tracker between acts I/II, III/IV and IV/V, under a side quest and on the either-step; the route to the undercity lift. The fight itself was run only in server tests.

## Update: quest props and what Halcyon says

- **35 quest props and people left the generator's default spot** for places their text describes: the tithe desk by the hay bales, the Drop lookout at the land's real edge, tuners by pylons, shore containers at the water. The desk was not put in the Tithe Office because Oswin works there. Text was corrected for the tithe desk and the cryo pod (its square has no water). A test stops the props from bunching again. Growth and stalls in those squares were regenerated.
- **Mercer, Vance, Juno and Ines Roux** say what became of Mr Brightly once `breach` is done (`BREACH_AFTERMATH`). A character who finished `breach` before the flags existed hears the old lines. Mercer's `off-the-books` report no longer claims he was killed.
- Every quest placement on the overworld was checked to be reachable on foot from the spawn. Ten spots were looked at in the live game; the other 25 and the new dialogue were not.

## Update: the other bosses, and the props looked at

- **The Orchard Keeper, the Precentor and the Warden of Null can be ended or contained**, with flags `keeper:`, `precentor:` and `warden:` + `ended` or `contained`. Kessel, Nakamura and Vale (at the end of the file) report on it; Fenn, Ysolde and Halloran speak of it afterwards. The Cohort has no containment profile and keeps one ending on purpose: the story lays it to rest. A test requires the choice of every boss in the main story that can be contained.
- **Lines that could never be heard.** Ines Roux's aftermath about Mr Brightly was hidden first by her own offer and then by her own "done" line, and Mercer's was hidden by a finished errand. The earlier test only checked that they existed. Aftermaths now come after the errands, and the test resolves what is actually said with every earlier side quest done.
- **`combineDialogues`** used to drop a person's plain chat when their last dialogue had none. It keeps the last one there is.
- **Props that contradicted their text.** The Combine cameras, the film camera, the watch log, the nameplate, the range targets, the casualty board and the shift recorder were wall models hanging in mid-air, and the dark billboard was lit. They have models of their own (`questPropModels.ts`), and a test keeps wall models off open ground. The casualty board's text no longer says it is on a wall.

Looked at in the live game: all 37 quest props on the overworld, Adebayo, Cass and Idris, the either-step in the tracker, and the new lines of Kessel, Fenn, Nakamura, Ysolde and Vale. All six fights (each boss ended and contained) were run through a real server on shipped content, with an operative far above their level, and set the right flag. Halloran's new line, the lines about the bosses being ended, and Mercer's, Vance's, Juno's and Roux's lines are only covered by tests. The party-credit path was not run live.

## Update (2026-12-02): the bosses at their own level, aiming to contain

`scripts/_bossfights.ts` runs a boss fight in-process on the shipped content. The operative is at the quest's recommended level in that level's armour line and best weapon, has `typicalFortitude`, exactly the Containment the boss needs, Research 1 and 10 of the food sold at that point. The bot policies are: `naive` (only attacks), `plain` (eats under 45%), `dodge` (also steps out of telegraphs and hazards), `adds` (also kills adds first) and `smart` (both). Usage: `node scripts/_bossfights.ts runs=8 boss=keeper,brightly policies=plain,dodge offset=0` (add `trace=1 why=1` to see each tick and every boss reset).

Two server bugs came out of it, both fixed, each with a test:

- **A boss dropped the player when its own add hit them outside its arena, then went home at full health.** Every boss can chase 17 tiles (leash 7 plus 10 while engaged), but the multi-combat arenas end 6 to 14 tiles out. Out there, an add's hit marked the player "busy elsewhere" and the boss let go. A boss and its adds now count as one fight (`sameEncounter` in `combatController.ts`).
- **Stepping out of a telegraph and attacking again could finish a boss the player meant to contain.** `engage` treated any attack on a weakened specimen as "finish it", even when the player had never been told it was weakened. Now finishing needs an attack while fire is held. Otherwise fire is held again with the notice.

Results after the fixes, 8 fights each (contained out of 8; the rest were knocked out, none killed by mistake):

| Boss (level, quest level, Containment) | plain melee / ranged / psionic | dodge melee / ranged / psionic | adds first |
| --- | --- | --- | --- |
| Orchard Keeper (19, 15, 15) | 8 / 8 / 8 | 8 / 8 / 8 | 0 in every style |
| Mr Brightly (29, 27, 25) | 6 / 5 / 8 | 8 / 8 / 8 | 0 / 0 / 8 |
| The Precentor (49, 46, 45) | 4 / 4 / 8 | 3 / 1 / 4 | 0 in every style |
| The Warden of Null (58, 56, 50) | 5 / 7 / 8 | 7 / 5 / 8 | 0 in every style |

What this says, for the owner to decide (nothing changed for these):

- **Killing the adds first is fatal.** Seed mites, choir echoes and Null staff come back every 40 to 60 ticks, up to 3 at a time, as long as the fight lasts. They are on-level regular creatures, so an operative who fights them never gets to the boss. Only Brightly's focus group (summoned once) can be cleared. Yet the Keeper's journal says "kill the mites first", and Brightly's says "cut the static, then the focus group, then the smile".
- **The Precentor is a coin flip for melee and ranged** at its quest level with 10 moss pasties, and dodging its ring and descant with this bot makes it worse. All four bosses strike psionically, so psionic operatives in warden armour win every fight, and win comfortably.
- **Containment gates.** Quest rewards alone reach Containment 12 by the end of the story. The main story requires 10 (`seed-stock`), 25 (`name-tape`) and 35 (`countersong`), and the bosses ask for 15, 25, 45 and 50. Containing the Keeper on schedule means about 1,470 XP past Containment 10, which is roughly 170 scarecoats at 8.6 XP each.
- The bot is not a player. It dodges to the nearest safe tile and does not kite, so the dodge column is a lower bound.

Also: `ARCHITECTURE.md` still described containment seals, which were replaced by clearance on 2026-11-10. The containment section now matches the code.

## Update (2026-12-02): the calls made on those findings

The owner said to keep going, so these were decided here, each one checked in the sim (`scripts/_bossfights.ts` now takes `dmg=1` to break the damage taken down by source):

- **The journals no longer say to kill the adds first.** The Keeper's journal and Kessel's line now say the mites keep coming and to stay on the Keeper. Brightly's journal now says to keep out of the static and the jingle and to keep at the smile. The adds are unchanged: they are there to pile on pressure, not to be cleared.
- **The Precentor.** With `dmg=1` its choir echoes dealt as much damage as the boss itself. The chorus now comes one echo every 60 ticks with at most 2 alive (it was 2 at a time, up to 3), and the cantus and descant come every 22 and 20 ticks (they were every 16 and 12).
- **Not psionic every time.** The Keeper's root snare and the Warden's lockdown now strike as melee. Each boss also switches its basic attack in a late phase, as the Precentor already did with ranged: the Keeper (below 50%) and the Warden (below 33%) to melee, Mr Brightly (below 30%) to ranged. Each announcement says so. Psionic operatives used to eat about half the food the others did; now the gap is small, except at the Precentor.
- **The Containment gates were left alone.** The requirements follow the quest level all the way through, which looks deliberate: containing a boss is the optional, harder path, and Containment is trained on its own.

Results, 16 fights each (contained out of 16):

| Boss | plain melee / ranged / psionic | dodge melee / ranged / psionic | adds first |
| --- | --- | --- | --- |
| Orchard Keeper | 16 / 16 / 16 | 16 / 16 / 16 | 0 in every style |
| Mr Brightly | 14 / 14 / 16 | 15 / 16 / 16 | 0 / 0 / 13 |
| The Precentor | 16 / 15 / 16 | 7 / 9 / 12 | 0 in every style |
| The Warden of Null | 15 / 16 / 15 | 16 / 14 / 16 | 0 in every style |

The "adds first" column was run before the phase changes. Food eaten per fight, plain policy, melee / ranged / psionic: Keeper 3.9 / 4.7 / 3.0, Brightly 9.0 / 6.8 / 4.0, Precentor 7.6 / 8.2 / 4.8, Warden 7.6 / 8.1 / 4.5.

Melee and ranged still do worse at the Precentor when they dodge. The bot steps to the nearest safe tile and loses time while the echoes keep hitting it, so this column is for a better player to judge.

## Update (2026-12-02): the facility levels walked, and a review loop on the boss changes

**Review.** Opus subagents reviewed the three boss commits. They found that the intent to finish a weakened specimen outlived a step away, a knockout and a boss reset; that an add kept hitting the boss's target after a second operative engaged it and then took the engagement back; that phase attacks were not validated; and that hazard ticks were shown in the phase's style. All four are fixed in `6026476`, with tests that fail without the fix. A second review of that fix found one narrow edge, also closed: a creature only turns on a rival who is not on a safe tile, is in its interest and is not busy elsewhere.

**Walked on the real GPU** (`scripts/_walk.mjs` with `"level"`, four spots each, default and low camera): Gallowglass Undercity, Tallow Holding, Vesper Deep and Null Below. Every spot drew at a median of 2 to 4 ms with no frame over 33 ms. One subagent per level reviewed the 32 screenshots, and the claims were checked against the images before anything was changed.

- **Null Below was Vesper Deep.** Both are `retitle(vault, …)` in `scripts/span/below.ts`, and Null set no ambience of its own, so the two looked the same, floor for floor. `retitle` takes `floors` now. Null Below has terrazzo rooms and grated walks, with cold, working lights and mist. Only `null-below.json` was regenerated (`node scripts/span/writeBelow.ts null-below`). The client's spores test now samples Vesper Deep.
- **The Grown Spire was an office tower.** Its model was `directorateSpire`, lit windows and all, standing in Vesper Deep's Cradle and on the Glass Steppe. It is a `precursorNeedle` now, which matches "a spire of glass that was not built". The new model was looked at in Vesper Deep only, not on the overworld.
- A capture at Tallow's south spot showed the character select screen. A rerun at the same spot was clean, and the cause is not known.

Left as they are: Tallow Holding shares Kestrel Intake's blueprint, but has its own ambience, furnace and props. Gallowglass has a walled pit open to the void beside its hall. Null's `vault-bloom` nodes look like reeds on a ward floor. Every level below ground floats over the night sky when the camera is pulled back.

## Update (2026-12-02): the interiors and the tram ride walked

**Walked on the real GPU** (`scripts/_walk.mjs`, default, low and rotated camera): 28 interiors where people work, chosen by standing next to the NPCs inside buildings (90 of the 94 on the overworld stand indoors), and the tram from Kestrel Commons to the Choir. `_walk.mjs` takes `flags` (added to the character) and per-spot `steps` (`{ ws, wait, shot, log }`), which is how the ride was boarded. Four Opus subagents reviewed the screenshots, and their claims were checked against the images and the layouts before anything was changed.

- **The tram ride works**: boarding, the ride card ("Ring Line · Next stop: the Choir"), arrival on the Choir platform with the car there.
- **Rendering inside was sound everywhere**: no holes, floating props, dark rooms or roofs left over the player.
- **Rooms did not read as what they were.** Twelve recipes furnished every building, so the Plough, the Static Bloom and Ninth Street Noodles were one kitchen with a stove, offices and lobbies read as break rooms with a "fridge" (the storage locker), and Last Post HQ was a shop. A building now has a `fit` (`places.ts`, `wilds.ts`): bar, arcade, bakery, records, lobby, courier, command, fixer, salvage, chapel, vigil, watch or reading. It swaps in furniture for that purpose and keeps every locker, contract board, mailbox, cooker and lift. Eighteen new pieces: back bar, bar stool, bar sign, arcade cabinet, bread oven, bread rack, filing cabinet, desk, pew, altar, candle stand, map table, radio set, weapon rack, sofa, pot plant, parcel shelves, crates. The storage locker is a three-door locker bank now. 37 squares were regenerated; outside the refitted rooms only generated ids were renumbered and a few street stalls moved.
- **Neon.** The generic neon sign no longer shows BAR or a cocktail glass, which had turned up on the arcade, a flat and the noodle bar; `bar-sign` does, on bars only. The rigged cabinet in the Plaza Arcade (quest `high-score`) uses the arcade cabinet model.
- **Dismissed after checking**: "street lamps in doorways" (no lamp stands within 2 tiles of any of the 4,208 building openings; the flagged ones are kerb pairs 4 tiles out seen at a low angle), "pews face away from the altar" (they face it; the ends were as tall as the back, so the back was raised), the Gallowglass "sign in the doorway" (a wall sign on the cut-away near wall).

An Opus review of the diff found Dune Watch Post carrying a `watch` fit on an office (only the lab recipe has it); it is a lab now. Twenty refitted rooms were walked again after the fixes.

Left as they are: rooms with the same fit share one layout (the three bars, the two lobbies, Kestrel Records and the Tithe Office, the Orchard Gatehouse and Tallow Forward Post), the low camera ends up behind towers, decks and rock at the Stacks, Heights, Courier Office, Mags' Post and Holding Block K, and Halcyon's blade signs still say BAR, HOTEL, RAMEN or CLUB at random.

## Update (2026-12-03): seams and props

Two subagents worked in parallel, one on props and one on the Seams and the water (`afaed0b..HEAD`).

- **21 props have real shapes** (`bd2a161`, `8a64c70`): the car, counter, lab bench, table, chair, bed, washer, notice board, bales, hedges, field walls, rocks, logs, tyres, scrap, rubble, sandbags, barricade and tripod. The scrap, rubble and field walls are shaded, the beds dressed and the tripod's legs closed.
- **Ambience shades across the Seams** (`9cdb129`). Light, fog, sky and weather blend from one region into the next over about 36 tiles either side of a border, so no border flips in a step.
- **Ground keeps its region's colours across a Seam** (`fee1c39`, `groundRegionsOf`). The land's noisy frontier puts one region's ground over the line into the next, and that ground is now coloured as the region it belongs to.
- **Ponds in five squares named for water** (`b2a2faa`, `2983d60`): Kestrel Lake, the Crater Shore, and Halcyon's quay, docks and strand. Their names, gauges, lights, cranes and gantries have water next to them now.

An Opus review of the range found no regressions and two faults, both fixed, each with a test that fails without the fix:

- **Ground took the other region's colours when it only lay near it** (`6dda754`). The search reached 24 tiles in eight straight lines, so any patch of the same kind nearby was recoloured. Now only ground joined to the other region's own ground takes its colours: contiguous through the same kind, with the Seam the only gap allowed. 250 tiles of gravel in Halcyon and the Steppe went back to their own region, such as the gravel ringing a rock outcrop near the Halcyon–Wreckfield Seam. The review also named concrete in the Steppe and asphalt in Harrow and the Wreckfield. Those are wedges of the Spindle's and Halcyon's ground, from `FRONTIER_SWAY` in `drawLand.ts`, joined to it across the Seam, so they keep that region's colours. Small islands of the frontier that do not touch the rest now keep the colours of the ward they are in.
- **Fallen logs of radius 2.4 had a side branch floating one voxel clear of the trunk** (`37890f3`). The branch and the bracket fungus are now placed against the trunk's edge, and a test requires every piece of every log to rest on the ground.

## Open

- Psionic is still the easiest style against Brightly, the Precentor and the Warden, though the gap is smaller. Dodging at the Precentor costs more than it saves for this bot. Whether the Containment gates on the bosses should come down.
- The bosses have been run only by the simulation bot, not played live at their level.

- `site-orchard`'s seed drawer, the bunk frame, the fridge and the casualty board still stand outdoors. Their text says so, so they were left.
- About 60 interiors with people in them have still not been walked, nor any building without people. Only one tram ride was taken.
- Site Orchard has no level below ground. The Ring Line is not a ring.
- The performance list of `2026-12-01-object-workers.md`.
- Levels below ground float over fog when the camera is pulled back. That is in the renderer.
- Props not yet redesigned: the bollard, hatch, eel trap, warning sign, bush and wrecked panel.

## Update (2026-12-03): roads

- **Roads join the towns across every Seam** (`scripts/span/roads.ts`). `ROADS` names 16 pairs of towns, Sites and hubs. `planRoads` routes each one five tiles wide over the whole Span. It goes round buildings, doors, props, nodes, footings and rail ends, crosses the track only on its footbridges and the Spill only at its plank fords, and keeps off the Seam strip and the track sides. Each square paints its stretch as `patch` steps in its region's surface: paving in Kestrel, a dirt track in Harrow, asphalt between paving kerbs in Halcyon, rust plates in the Wreckfield, grating on the Steppe and asphalt up to the Spindle. So the surface changes at the Seam, whose plating stays showing. Street dressing and growth keep off the road. Only the 52 squares the roads cross were regenerated. `spanRoads.test.ts` requires a road up to every Seam from both sides.
- The renderer blends natural ground into natural ground (dirt, gravel, soil, rust, grass) with broad noise. Dirt and rust roads read as tracks with ragged edges. Gravel on the Steppe and plating in the Spindle were too close to the ground and the Seam, and were changed after the walk.
- **Why `drawLand.ts` no longer reproduces the land plan:** `db35681` moved quest props, and `drawLand` keeps 12 × 12 tiles clear round every quest placement when it picks the flattened site for each wild building. The sites, their `rise` polygons and the frontier fills moved with them. The committed plan was drawn before that commit. Nothing is broken, but redrawing the land would move wild building sites. Do not redraw it without cutting every square again.
- **Why `_walk.mjs` landed on the character select screen:** Vite's HMR reloads the page whenever another agent edits a client file, which drops the session back to character select. A walk run with `server: { hmr: false, watch: null }` (a Vite config passed with `--config`) and a deploy loop that waits for `world.entered` never missed.

Open from this pass: the network is a tree (no ring road), some Halcyon links are a few tiles long because the pads are close, and Harrow's dirt track looks like a muddy smear where it is wide.

## Update (2026-12-03): roads, rock below ground, second prop pass

- **Roads join the towns across all five Seams** (`23318dd`, `d2505a9`). `scripts/span/roads.ts` routes 16 town-to-town roads, 5 tiles wide, laid as patch steps before street dressing and growth, so the land plan is untouched. They cross the track only on footbridges and the Spill at its plank fords, and change surface at each Seam: paving in Kestrel, dirt in Harrow, kerbed asphalt in Halcyon, rust in the Wreckfield, grating on the Steppe, asphalt in the Spindle. 52 squares were regenerated. `spanRoads.test.ts` checks a road meets every Seam from both sides.
- **Levels below ground are enclosed in rock** (`bad0b43`, `0920300`). `render/world/enclosingRock.ts` builds one rock mesh for any level without land below depth 0 (Kestrel Intake, Gallowglass, Tallow, Vesper, Null), rising to cave walls that fade into fog. Rock near the line from the camera is cut away. Every level, the overworld included, fades in from black on arrival (at most 1.5 s).
- **Second prop pass** (`d35e298`, `c75843a`): bollard, hatch, eel trap, warning sign, bush, wrecked panel, stump, street lamp, path light, flood mast, AC unit, motorbike, dumpster, vending machine, security camera, siren beacon, litter bin, burn barrel, bar stool, pot plant, planter.
- **Why `drawLand.ts` no longer matches the land plan:** `db35681` moved quest props, and drawLand keeps a 12×12 area clear around each one when it places wild buildings. Nothing is broken; the plan was never redrawn.
- **`_walk.mjs` landing on character select** happens when Vite reloads the page because a client file changed while the walk ran.
- An Opus review of these commits found no bugs. Frame times measured again on a quiet machine: medians 2.5–3.9 ms and p95 at or under 6 ms everywhere. Each level still has a few hitches of 35–150 ms, on the overworld as well, from outside the frame callback (at most 12 ms CPU and 3.2 ms GPU in any one frame).
- **Accident:** a subagent removed git worktrees whose `node_modules` linked to the repo's, which wiped `node_modules` and the `packages/` contents. Tracked files were restored from git. Subagents must not use worktrees or symlinks here. 14 files still show as modified with no content diff (line endings only).

Open from this round:
- The 35–150 ms hitches outside the frame callback; their cause is not known.
- At Glass Steppe (768,400), (930,470) and Harrowgate the deploy button never appeared during walks.
- Harrow's dirt road and the Wreckfield's rust road have ragged edges from ground blending. Some Halcyon roads are only a few tiles long.
- Dust specks drift over the rock below ground. Only the Kestrel lift was ridden.
- Props still to redo: wall vent, cable run, trash bags, tall grass, wildflowers. The motorbike and AC unit are still blocky.
