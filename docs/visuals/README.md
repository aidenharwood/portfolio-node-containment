# Meridian after dark

The split M on the terminal, the Intake gate and the back of a recruit’s jacket belongs to the same employer. Keep the Directorate easy to recognise even on Halcyon’s busiest street.

![The sign-in terminal, with the Directorate mark and the breach over Halcyon.](terminal.webp)

Use [the interface palette](../../packages/client/src/styles/tokens.css) for new screens. Keep the condensed type for headings and controls, and use the monospaced face for readings, logs and instructions. The sign-in artwork lives in [the client assets](../../packages/client/public/halcyon.webp). Its fractured ring appears in the outdoor night sky.

## Neon Row

![A Plasteel operative outside the Static Bloom in the rain, with the field HUD and inventory visible.](neon-row.webp)

The flower picks out the Static Bloom across the street. The same approach gives the clinic a cross and the market a basket. Give each shop one large, readable sign. Keep the smaller details near its edges, where a lamp, an open shutter or a second colour in the glass can tell the player more as they approach.

A shop’s lettering, glow and entrance share a definition in [wayfinding.ts](../../packages/client/src/render/world/wayfinding.ts). Keep the window pattern in [levelVoxels.ts](../../packages/client/src/render/world/levelVoxels.ts) and its distant version in [facadePattern.ts](../../packages/client/src/render/far/facadePattern.ts) in step. Check it from across the street and again with the camera pulled back.

## Site Kestrel

![The Intake approach at Site Kestrel with bay markings and the recruit HUD.](intake.webp)

At Kestrel, the pale enamel, graphite plinths and heavy door seals belong to a working containment facility. Keep a clear lane in front of the door. Amber chevrons lead the eye through the threshold. Use cyan for instruments and player position. Keep danger cues distinguishable from shop lighting by their shape and motion.

Start a recruit and reset the camera with Home. The first view should show the whole Intake name, the painted 02, the recruit and the door. Check that the roof sign clears when the player enters. On a phone, check rotation, the walk toggle and the submit button in both orientations.

## Personnel and equipment

![Six NPC uniforms, six tiers of Bulwark armour with pulse carbines, and six creature models rendered by the portrait studio.](field-models.webp)

Use a silhouette first. Kade wears a tool apron, Vale wears a peaked cap and Tam carries a radio. A player’s equipped piece replaces the uniform in that slot. The kit should still read as the same item on the ground, on the character and in a small inventory icon.

- Assign NPC clothing in the shared Span cast and shape it in [wardrobe.ts](../../packages/client/src/lowpoly/wardrobe.ts) (`UNIFORM_ISSUE`).
- Share visor, plate and crown details through [gearDetails.ts](../../packages/client/src/render/items/gearDetails.ts). In the dev server, open [the gear gallery](http://localhost:5173/gear.html?one) to compare silhouettes and icons by tier.
- Shape creatures in [the bestiary](../../packages/client/src/lowpoly/bestiary/index.ts). Give anomalies a feature that reads from above. The Vault Echo has separated bands of light, the Glass Hound has a transparent body and the Red Twin has a paired head.

The model sheet uses the game’s portrait renderer. The street views show local test characters in Chromium with software WebGL. The capture script waited for nearby terrain to load and paused the animation loop for a still frame.
