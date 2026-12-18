# Handoff: graphics tiers for weak and strong graphics cards

Written 2026-12-18. Picks up the graphics work after `65b307b`. The aim: Low runs on a weak graphics card at full resolution, and Ultra looks better than High.

## How to look and measure without a GPU

No GPU was available, so this session measured under lavapipe, Mesa's software Vulkan driver, through ANGLE. It stands in for a very weak graphics card: frames take hundreds of milliseconds and nearly all of it is GPU time, so relative costs between settings show clearly. The absolute numbers mean nothing.

`scripts/_walk.mjs` is written for Windows. A Linux copy needs three changes: kill children with `process.kill(pid, 'SIGKILL')` in place of `taskkill`, launch `/opt/pw-browsers/chromium` with `--no-sandbox` and without `--use-angle=d3d11`, and run with `CHROMIUM_WEBGL_RENDERER=lavapipe` in the environment. Its frame counter only watches canvases at least 1200 pixels wide; lower that to 700 to measure a pixel ratio of 0.75 at 1280 × 720. Setting the stored settings per spot (after the session token, before the second navigation) lets one run compare presets. Run it from a separate `git worktree` so editing client files does not reload the page mid-run. One spot takes about five minutes.

## What a frame cost

Neon Row, default camera, 1280 × 720, median GPU time per frame under lavapipe:

| Settings | ms |
| - | - |
| High (Auto anti-aliasing is 4× multisampling at this size) | 1,063 |
| High, anti-aliasing off | 551 |
| High, glow off | 1,011 |
| High, shadows off | about the same as High |
| High, no post-processing at all | 519 |
| old Low (0.75 resolution) | 247 |
| old Low at full resolution | 361 |
| new Low (full resolution, Fast anti-aliasing) | 364 to 387 |
| new Low, anti-aliasing off (straight to the canvas) | about 195 |
| Ultra with occlusion, anti-aliasing off | 726 |

Multisampling was half of High's frame; glow and shadows were small. Runs vary by 10 to 20 % with the rain and the creatures, so only large differences mean anything. Greedy meshing was considered and measured offline first: only about 6 % of a chunk's quads could merge, because voxel colours vary voxel by voxel, so it was not done.

## What changed

- **Fast anti-aliasing**: one FXAA pass that also tone maps (so it replaces the output pass rather than adding one). Low uses it at full resolution instead of rendering at 0.75; Auto uses it below a pixel ratio of 1.
- **Surface detail** (Low, Medium, High): lights read per grid cell (8, 12, 16, nearest first), ground-mist march steps and noise octaves (2 and one, 4 and two, 8 and two), and the wet sheen (off on Low; streaks stay on every level, they carry the rainy neon look). It also sets floor-texture anisotropic filtering (1, 4, 8).
- **Straight to the canvas** when nothing needs the composer.
- **Top end**: Supersample resolution (1.5 times the device pixel ratio, at most 3), Ultra shadows reaching 32 tiles from the focus instead of 20 at a finer texel, and ambient occlusion from depth (on in Ultra), described in `ARCHITECTURE.md`.
- **Medium uses Fast anti-aliasing** instead of 2× multisampling, since first launch now sends integrated graphics such as Iris Xe there.
- **First launch** picks Low, Medium or High from the graphics card's name, cores and memory (`suggestPreset`).
- **Hidden avatar previews.** Profiling a walk at Low showed `drawImage` in the portrait studio taking 60 % of the main thread: the equipment and dossier tabs' previews were drawn and copied out of WebGL every frame while hidden. The studio now skips previews that are not visible; main-thread runs over 35 ms in the walk fell from 117 (15.8 s in all) to 4 (182 ms).
- **Near reach.** The Near view distance (Low) builds 3 × 3 full chunks instead of 5 × 5. At Neon Row's low camera that took 575 calls and 1.98 million triangles to 394 and 1.22 million, CPU per frame from 9 to 6 ms and the JS heap from about 430 to 240 MB. A tall model two chunks away is then not built (the far view draws only nature props), so landmark beacons fade in from 28 tiles instead of 60.

The first build of surface detail indexed the light grid with the smaller per-level count as its stride, so Low read the wrong lights and the streets went dark. A test now checks the generated shader walks the grid at its full stride.

## Open

- At Near, a tall model two chunks away shows only its beacon until the camera comes within a chunk of it. A far stand-in for tall models would close that.
- Nothing was measured on a real GPU. Fast anti-aliasing and the composer skip are what matter most on integrated graphics; check Low on one.
- Under lavapipe, rendering to the composer's half-float target cost about as much as everything else in Low's post chain. On real hardware it is bandwidth, and Low still pays it whenever Fast anti-aliasing is on.
- Occlusion was compared on and off at Neon Row by night, Harrowgate by day (open fields, terraces, a shop interior) and the Kestrel Intake facility level: it shades step corners, wall bases, shelves and the ground under props and people, with no halos at depth edges. Water does not write depth, so the bed under it is shaded through the water; that was not looked at.
