# New Meridian after dark

![Floodline at street level.](meridian/street.webp)

The city is low-poly, wet and lit by its own signs. Everything is drawn in code. There are no model or texture files.

## The marks people learn

| Mark | Means |
| ---- | ----- |
| Red scanner ring | Ration access, and someone checking who you are |
| Lit line map | A route: a tram, the riverbus or a walk |
| Twin red bars | Quarantine |
| Split M | MCorp owns it |

Colour and silhouette have to work at phone scale without reading the lettering. Give each shop one large, readable sign and keep the smaller details near its edges.

## Shapes

- Start with the outline. Chunky, flat-shaded modules with dark gaps between them read as machines. Give each silhouette something uneven, such as one heavy shoulder, an antenna or a pack.
- Cut corners, armoured housings, light strips, louvres, tinted glass and cables read as this city. Timber trim, clay tiles, flower boxes and sash windows do not.
- Windows are holes with tinted glass and a real room behind them. Never paint a room or a figure onto a wall.
- Keep small lights bright and large lit faces dim, so signs stand out from what they hang on.
- Everything is built round a person who stands 1.8 tiles tall. Railings, ladders, sills and doors at the right size are what make a tower look tall.

## Where the look lives

- Interface colours are in [tokens.css](../../packages/client/src/styles/tokens.css). Use the condensed type for headings and controls, and the monospaced face for readings, logs and instructions.
- Props are in [lowpoly/props](../../packages/client/src/lowpoly/props/index.ts), walls, doors and roofs in [lowpoly/walls](../../packages/client/src/lowpoly/walls/face.ts), windows in [glazing.ts](../../packages/client/src/lowpoly/glazing.ts), and creatures in [the bestiary](../../packages/client/src/lowpoly/bestiary/index.ts).
- People's clothes are in [wardrobe.ts](../../packages/client/src/lowpoly/wardrobe.ts). A piece of equipment replaces the uniform in its slot, and has to read as the same item on the ground, on the character and in a small inventory icon.
- Open [the model viewer](http://localhost:5173/lowpoly.html) while `npm run dev` runs to see the models on their own.

| W1 quarantine entrance | Containment vessel |
| --- | --- |
| ![MCorp airlock](meridian/airlock.webp) | ![W1 pressure vessel](meridian/wet-well.webp) |
