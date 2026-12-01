# Handoff: the Span walked on a real GPU

Written 2026-12-01. Picks up the world and graphics loop after `6f3a4f6` (the far detail and landmark work). The earlier sessions only had software WebGL; this one measured and looked at the live game on an RTX 2080 Ti at 1920 × 1080, High preset, dev build, frame cap off.

## How to look and measure

`node --no-warnings scripts/_walk.mjs config.json out-dir` starts its own server (throwaway database), Vite and headless Chrome on the real GPU, stands a fresh character at each spot, checks it spawned there, takes screenshots and reports frame, CPU and GPU times, draw calls, shader links over 15 ms and, with `"prof": true`, what the slow stretches spent their time on.

```json
{ "out": "run", "prof": true, "settle": 14000, "spots": [{ "name": "neonrow", "x": 352, "y": 168, "walk": [[20, 0], [40, 0]] }] }
```

Give it a settle of 14 s or more: at 8 s the far view may not be up yet, which looks like a missing skyline. GPU times read 0 for many frames, so trust CPU and frame times first. It needs about 150 MB of disk while it runs. Windows paths to Chrome are written into it.

## What changed

- **Guidance routes.** Searches stopped at 40,000 nodes on an island of 488,000 walkable tiles, so far objectives had no route, and the failed search ran again on every step. They are now sliced over frames and cover the island.
- **Water** was compiled and swapped as a back and a front variant on every draw, with a program per palette. It is one pass and one program.
- **Shader warm-up** for the voxel, top, scatter, water and far materials.
- **Far windows** fade with their towers and are subdued by day (`airGlow`).
- **Rail ends** at Lower Lawns, Candle Flats and the Terminus have buffer stops (`scripts/span/railEnds.ts`).

| Walk | frames over 50 ms before | after | median frame before | after | worst CPU frame before | after |
| - | - | - | - | - | - | - |
| Neon Row | 42 of 641 | 3 of 903 | 15.0 ms | 14.2 ms | 1,611 ms | 79 ms |
| the Choir | 32 of 516 | 2 of 642 | 14.1 ms | 13.3 ms | 98 ms | 101 ms |
| Last Post | 31 of 526 | 4 of 563 | 13.7 ms | 14.9 ms | 101 ms | 71 ms |
| Rustwater | 34 of 542 | 3 of 615 | 13.1 ms | 13.9 ms | 126 ms | 75 ms |

One run each, unprofiled. The runs before settled for 7 s and those after for 14 s, so some of the gain at the start of a walk is settling. The quest followed was across the island from every spot but Kestrel, which is the worst case for the route search. The slightly higher medians at Last Post and Rustwater are the sliced search at work.

The work continues in `2026-12-01-object-workers.md`, whose open list replaces this one.

## Open

- **The 466 ms frame at the Choir** was seen once, on an earlier build of this change, and did not come back in two later runs. Its cause is not known.
- **Streaming hitches** that remain are main-thread work a chunk: meshing a large model the first time it is met (`objectMeshesFor`, the cooling tower among them), merging decor (`buildDecor`) and placeholders. Moving object meshing into the mesher workers is the next step.
- **Draw calls.** A low camera pulled back draws 1,100 to 1,300 calls in 10 to 13 ms of CPU, nearly all of it three.js walking and submitting meshes, while the GPU has room. Freezing matrices on static meshes and merging more of them is worth more than any shader work.
- **Cold load** still links about 700 ms of portrait-studio shaders on the main thread.
- **Last Post's skyline** is dimmer but its nearest towers still read as windows before walls, because their walls match the sky.
- Only hubs, a few streets and the rail ends were looked at. The Seams, the tram ride, interiors and the facility levels have still not been walked.
- `scripts/_*` is not typechecked, and `scripts/span/railEnds.ts` is only proven by running.
- The open items of `2026-11-22-the-span.md` other than the rail and the walk still stand.
