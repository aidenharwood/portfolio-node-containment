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

## Open

- `site-orchard`'s seed drawer, the bunk frame, the fridge and the casualty board still stand outdoors. Their text says so, so they were left.
- The other bosses that are asked for dead can take the same choice.
- The tram ride, most interiors and the facility levels below Gallowglass, Tallow, Vesper and Null have still not been walked.
- Site Orchard has no level below ground. The Ring Line is not a ring.
- The performance list of `2026-12-01-object-workers.md`.
