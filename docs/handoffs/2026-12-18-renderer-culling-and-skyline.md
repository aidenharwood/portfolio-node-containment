# Handoff: chunk culling, merged lamps, worker placeholders, night skyline

Written 2026-12-18. Picks up `2026-12-01-object-workers.md` after `65b307b`. Its open list is answered or carried over below.

## How this was measured

This session had no GPU. `scripts/_walk.mjs` now runs on Linux as well as Windows: on Linux it starts `/opt/pw-browsers/chromium` with SwiftShader (set `CHROME` to use another browser) and the dev server as before. Under SwiftShader a frame takes 0.3 to 1.4 s, so frame and GPU times mean nothing. The numbers below are script time inside the animation frame (`cpu` in the walk output), draw calls, triangles, CPU profiles and allocation samples. Re-measure on a real GPU the way `2026-12-01-real-gpu-walk.md` describes before quoting frame times.

The walk script also takes `alloc: true` (allocation sampling, printed as `ALLOC`) and `busy` (hot functions without idle time).

## What changed

- **Portrait previews** (`render/portraitStudio.ts`) draw only while their canvas is on screen (an `IntersectionObserver`), plus one first draw per subject. Hidden Loadout and Dossier previews used to render and read back every frame. On a Neon Row walk the long main-thread runs fell from 12.4 s to 0.25 to 0.41 s.
- **Chunk culling** (`LevelScene.cullTo`, called by `GameRenderer` every frame). A chunk whose bounds, stretched along the key light's shadow by its height, miss the camera's frustum is hidden. A hidden chunk is not drawn, animated, updated or picked; picking only looks at interactive objects in shown chunks (`shownInteractiveObjects`). Covered by `test/chunkCulling.test.ts`, including a chunk kept for the shadow it casts into view.
- **No per-frame walk of static matrices.** `scene.matrixWorldAutoUpdate` is off; `GameRenderer.updateMovingMatrices` updates every top-level child but the level root. Anything that moves inside a chunk calls `updateMatrix` and then `updateMatrixWorld` (parts, doors, rings, depleted objects already do).
- **Lamps and moving props join the decor.** The body of every prop with no interactions and no door is merged into its band's decor mesh, lit ones included (street lamps, path lights, neon signs). A prop with moving parts keeps a group holding only those parts. An object placed into a chunk that is already built stands alone until the chunk rebuilds. Light beams draw in one pass instead of two.
- **Allocation-free hot paths**: the field light grid (`voxel/fieldLights.ts`), the roof segment test (`world/roofs.ts`) and the minimap's north badge and gradients.
- **Placeholders are meshed in the worker pool** (`requestPlaceholder`), just ahead of their chunk's own jobs, and only wrapped on the main thread. The camera's own chunk, a scene with nothing drawn and a failed job still build on the main thread. A test checks the worker's placeholder equals the main thread's.
- **Guidance routes untangle in n log n** for long reaches. A 3,000-tile route went from 14 ms to 1.4 ms each time a plan finished. Short reaches keep the scan, and a test checks both against the old scan on random routes.
- **Night skyline.** At night a far facade's wall keeps part of its own colour through the haze and is dimmed (`NIGHT_SILHOUETTE`, `NIGHT_WALL_DIM` in `far/farMaterial.ts`), so far towers read as masses behind their windows. Daytime is unchanged. At Last Post the near towers went from brighter than the sky (70, 85, 112 against 56, 71, 94) to darker (53, 67, 90); see `2026-12-18-skyline.jpg`, before above and after below.

## Measured

SwiftShader, one run each. For the standing views, before is the start of this session. The walk was first profiled after the culling and decor changes, so its before is just ahead of the worker placeholders and the faster untangle.

| What | Before | After |
| - | - | - |
| Neon Row, standing, 480 × 270: script per frame (median) | 5.1 ms | 3.3 to 3.4 ms |
| Neon Row, standing, 480 × 270: draw calls | 352 | 283 |
| Neon Row, low camera, 1600 × 900: draw calls | 721 | 556 |
| Kestrel, low camera, 1600 × 900: draw calls | 630 | 534 |
| Neon Row walk, 960 × 540, three legs: script per frame, 95th / 99th percentile | 36 / 67 ms | 23 to 31 / 33 to 35 ms |
| Same walk: main-thread runs over 50 ms | 4, 204 ms in all | 0 or 1, 43 ms |

Merged decor is culled a band at a time, so triangles rose where draws fell: Neon Row standing went from 1.63 M to 1.93 M. Check GPU time on real hardware.

Looked at after the changes: Kestrel, Neon Row, Harrowgate, Last Post, Windpump Rise and Seam Wood, at the default, low and turned cameras. No chunk is missing at the edges, lamps and neon stand where they did, and Windpump Rise's rotors turn on their static towers.

## Open

- **A real-GPU walk** of the four spots in `2026-12-01-object-workers.md`, to confirm frame times and the cost of the extra triangles.
- **What is left in a slow frame while walking**: the sliced route search (`advance` in `pathfinding.ts`), unpacking worker replies (`worker.onmessage`) and garbage collection. Allocation per frame was about 470 KB before the allocation fixes and was not measured again.
- **Draw calls left** at Neon Row are mostly chunk walls and roofs, decor bands (four to a chunk, again for shadows) and the moving parts of decor props: each blinking guide light or flickering neon tube is its own draw (about 55 emissive draws there). A blink driven by a shader could merge them.
- **Cold load** still links the portrait studio's shaders, because each subject draws once so a preview is not blank when it first shows.
- **Placeholder jobs** share the pool with structure and object jobs. Loading time with them was not measured.
- The night skyline constants were tuned at Last Post and Neon Row only.
- Props on light roofs (the white station roofs at Harrowgate and Seam Wood) show no shadow because the key light sits behind the camera and their shadows fall behind them. Widening the shadow frustum changed nothing there, so coverage is not the cause.
