# New Meridian after dark

![Floodline at street level.](meridian/street.webp)

The city is low-poly, wet and lit by its own signs. Everything is drawn in code. There are no model or texture files.

## The marks people learn

| Mark | Means |
| ---- | ----- |
| Lit board over a gate | The centre of the city. Behind it, a padlock marks the lockers, a rising line the exchange and a clipboard the contracts |
| Red scanner ring | Ration access, and someone checking who you are |
| Lit line map | A route: a tram, the riverbus or a walk |
| Flame, cog, flask and pan in neon | The four workbenches, in the Commons |
| Green cross | A clinic that will patch you up |
| Twin red bars | Quarantine |
| Split M | MCorp owns it |

Colour and silhouette have to work at phone scale without reading the lettering. Give each building one neon sign that shows what goes on inside, and keep the smaller details near its edges. Never write the name on it.

## Neon

Night City in *Cyberpunk 2077* is the reference for the street, and Old School RuneScape for how clearly it reads. From the first, take the density: signs stacked up the walls, Japanese lettering beside pictures, warm shopfronts under cold towers. From the second, take the restraint: one idea in one place, and nothing standing where nobody would put it.

- **Thin tube that keeps its colour.** Draw a picture as one fine line and let it glow in its own hue. A fat tube burns to white and reads as plastic.
- **One colour a picture.** Add a second only for the part that matters, such as a keyhole or a flame.
- **Tube, frame, dark wall.** Put a sign on a steel frame in front of something dark, or give it a dark box of its own with a lit edge.
- **Pictures first.** The picture is the sign. Kana beside it is texture, and nobody has to read it.
- **Mix the kinds.** A street needs more than tube: backlit panels with dark print (`lightbox`), a letter to a box (`stack`), tall blades (`blade`) and red paper lanterns along anywhere that feeds people (`lanterns`).
- **Give each district a lean.** The Spill is pink, violet and orange. Central is amber, cyan and red. Floodline is cyan, amber and red.
- **Stack the heights.** Stall boards sit at 3 tiles, wall signs at 3 to 6, roof scaffolds above that, and screens and lettering on the towers across the water. A long street should show all of them.
- **Leave dark gaps.** Group the detail, then give the eye plain wall to rest on.

### Movement

Every sign does something, and what it does belongs to the picture: a coat is stitched, an eel swims, a valve turns. Give each stroke a beat from [neonBeat.ts](../../packages/client/src/lowpoly/neonBeat.ts).

| Beat | Looks like | Use it for |
| ---- | ---------- | ---------- |
| `hum` | Barely moves | Every tube without another beat |
| `faulty`, `tired` | Stutters now and then, or hardly catches | One letter, border or filament on a sign, never the whole picture |
| `breathe`, `blink` | Swells, or goes on and off | An eye, a warning lamp |
| `swapped`, `posed` | Two pictures in turn, quick or slow | Flames, a tail, a spanner |
| `turn` | Three pictures in turn | A spinning coin |
| `chase`, `fill` | Light running along, or filling up and starting again | A heartbeat, bubbles, a rising line |

Nothing flashes more than three times in a second. **Moving neon** in the graphics settings holds every sign still on its first picture, so that one has to work alone. It is on by default, except on a device that asks for reduced motion.

## Shapes

- Start with the outline. Chunky, flat-shaded modules with dark gaps between them read as machines. Give each silhouette something uneven, such as one heavy shoulder, an antenna or a pack.
- Cut corners, armoured housings, light strips, louvres, tinted glass and cables read as this city. Timber trim, clay tiles, flower boxes and sash windows do not.
- Windows are holes with tinted glass and a real room behind them. Never paint a room or a figure onto a wall.
- Keep small lights bright and large lit faces dim, so signs stand out from what they hang on.
- Everything is built round a person who stands 1.8 tiles tall. Railings, ladders, sills and doors at the right size are what make a tower look tall.

## Where the look lives

- Interface colours are in [tokens.css](../../packages/client/src/styles/tokens.css). Use the condensed type for headings and controls, and the monospaced face for readings, logs and instructions.
- Every model is built from code in [packages/client/models](../../packages/client/models/bake/index.ts): props in [props](../../packages/client/models/props/index.ts), walls, doors and roofs in [walls](../../packages/client/models/walls/face.ts), windows in [glazing.ts](../../packages/client/models/walls/glazing.ts), and creatures in [the bestiary](../../packages/client/models/bestiary/index.ts).
- People's clothes are in [wardrobe.ts](../../packages/client/src/lowpoly/wardrobe.ts). A piece of equipment replaces the uniform in its slot, and has to read as the same item on the ground, on the character and in a small inventory icon.
- Open [the cache browser](http://localhost:5173/cache.html) while `npm run dev` runs to see any model, texture or animation on its own.

| W1 quarantine entrance | Containment vessel |
| --- | --- |
| ![The W1 Headhouse and its water tower](meridian/headhouse.webp) | ![W1 pressure vessel](meridian/wet-well.webp) |

| Inside a building | On a roof |
| --- | --- |
| ![Flats round the landing on Level 3 of Block 12](meridian/upstairs.webp) | ![The Knocker beside Unit 13](meridian/roof.webp) |
