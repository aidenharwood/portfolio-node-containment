# Handoff: objects meshed in workers, half the draw calls

Written 2026-12-01. Picks up `2026-12-01-real-gpu-walk.md` after `8e3ba15`. How to look and measure is described there and has not changed; read its "How to look and measure" first. Do not edit client files while a walk runs, and run one walk at a time (it uses fixed ports).

## What changed

- **Object jobs.** `objectMeshesFor`, decor merging and floor scatter moved off the main thread (`world/chunkObjects.ts`, `world/objectMeshes.ts`, `requestObjects` in `world/chunkMesher.ts`). Meshing a tower had cost 29 to 54 ms in one step. Animations are closures, so the client still runs the model's builder (6 ms at most) for the few models that move. The editor and a failed worker build the same thing locally.
- **Frozen matrices** for everything in a chunk and for the scene itself (`world/frozenMatrices.ts`). New code that moves something in a chunk must call `updateMatrix`.
- **Draw calls.** A chunk's floor is one mesh instead of 16 strips, its scatter one instead of 16, and scatter past its dither distance is hidden.

## Measured

RTX 2080 Ti, 1920 × 1080, High, dev build, cap off, 14 s settle, unprofiled, one run each, both on the same day. The machine was about twice as fast as when the previous handoff was measured, so do not compare with its table.

| Walk | median frame | 99th percentile | worst frame | over 33 ms | draw calls |
| - | - | - | - | - | - |
| Neon Row | 7.3 → 5.0 ms | 19.2 → 9.4 | 47 → 33 | 2 → 0 | 1,349 → 750 |
| the Choir | 7.2 → 4.5 ms | 15.3 → 11.8 | 67 → 27 | 2 → 0 | 1,435 → 681 |
| Last Post | 7.8 → 4.2 ms | 19.9 → 11.3 | 58 → 25 | 2 → 0 | 1,357 → 659 |
| Rustwater | 6.5 → 3.9 ms | 15.9 → 9.7 | 46 → 34 | 3 → 1 | 1,237 → 550 |

Screenshots at Neon Row, the Choir and Rustwater match apart from weather, wandering creatures and blinking signs. Harrowgate's windpumps turn. Final Seam's and Seam Wood's buildings and the first level under Site Kestrel were looked at for the first time and are sound.

The work continues in `2026-12-01-story-flow.md`. The list below still stands. The renderer work continues in `2026-12-18-renderer-culling-and-skyline.md`, whose open list replaces the slow-frame, draw-call and cold-load items here.

## Open

- **What is left in a slow frame** has not been profiled since this change. Before it, the rest was the sliced route search (8 to 16 % of slow stretches), the portrait studio and the minimap (3 to 4 % each) and picking under the cursor (`pickAll`, 4 %, which raycasts every interactive object on every refresh).
- **Draw calls** left are mostly decor bands (four to a chunk, drawn again for shadows), walls and separate objects. Decor could merge to one mesh a chunk.
- **Worker memory.** Three workers each shelve up to 160 models. Their heaps were not measured.
- **Loading** was not timed. The object jobs share the pool with structure jobs.
- The 466 ms frame at the Choir still has no known cause and was not seen again.
- **Cold load** still links about 400 ms of portrait-studio shaders on the main thread.
- The tram ride, the other facility levels and most interiors have still not been walked. Doors opening are covered by a test and were not seen live.
- Last Post's nearest towers still read as windows before walls.
- The open items of `2026-11-22-the-span.md` other than the rail and the walk still stand.
