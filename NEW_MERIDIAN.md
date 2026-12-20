# New Meridian

A footpath through an orchard ends at a municipal pump house. Every apple in the orchard is full of salt water. The padlock on the pump house carries an MCorp asset number. That's how you find a dungeon here.

## World rules

* Start outside. Give the player a landmark to walk towards, a useful errand in sight and a tempting wrong turn. A settlement should support a quiet evening of training, trading or talking to neighbours without entering a facility.
* Build one connected surface in stretches. Paths follow water, field boundaries and old service roads. Give each region two ways through, a long sightline to its next landmark and a reason to return. Save trams for journeys players have already made on foot.
* MCorp owns the water, power, transport and incident reports. Most residents know the company through bills and work orders. Tell the other half of the story through examine text, evidence, strange creatures and small domestic inconveniences.
* Every major dungeon has a physical entrance, a local symptom, a containment rule and a change back on the surface. Players can escape at any time. Re-containment is personal and persistent. Keep shared creatures available to the next party. A kill alone cannot certify a site.
* Keep the surface legible from the high camera. Use broad greens, earth paths, timber, warm roofs and water. Reserve hard white light, black glass, stencils and hazard stripes for MCorp installations. Dense cyberpunk streets are a destination.

## First playable coast

[Play New Meridian](https://containment.aidenharwood.uk/?world=meridian) · [Play the original Span](https://containment.aidenharwood.uk/?world=span)

![The well, market, forge and working mill on Alderwick Green](packages/client/public/meridian.webp)

```
     Alderwick parish · 96 × 80                  W1 · 52 × 46
                  north                               north
                    ↑                                   ↑
   Pine wood     ~ river ~    Pump house          Pressure vessel
       |         ~       ~       |                / Wet well  \
   Bell Orchard == high bridge ==+          West valve   |   East valve
   and mill      ~       ~       |           Filters     |   Turbines
       |         ~       ~     East bank          \     |     /
   Village well === low bridge ==+                  Intake
   Inn • forge   ~       ~       |                    ↓
       |         ~       ~    The Scald             Lift up
   Ferry pier → Outer Reach
```

**The Thirteenth Stroke** starts with a well that rings for every household in Alderwick. There are twelve houses. Provision at the village, cross the river, isolate the feeds in W1 and recover the source alive. Seal the wet well and go back to hear who the extra bell was for. The restored inspection line gives a permanent short route between the well and W1. The first run teaches movement, field work, fabrication, food, trading, storage, contracts, combat styles, study, loot and containment. The follow-up at Lantern Quay covers the exchange and trams.

| The MCorp pump house on the east bank | The wet well directly below W1 |
| --- | --- |
| ![W1 entrance](docs/visuals/meridian/pump-house.webp) | ![W1 pressure vessel](docs/visuals/meridian/wet-well.webp) |

The ferry keeps the existing Outer Reach coast, its economy and longer quest chain accessible while new mainland terrain is built. The original Span remains a separate world. Site 09, Calder and their cases are retired. Returning characters keep their account, equipment, supplies, skills and coast progress. The new case opens at the well, including for people who finished the former tutorial. Old Breakwater links still work.

### Building the next stretch

The two layouts come from [the landscape generator](scripts/span/meridian.ts). Run `node scripts/span/writeMeridian.ts` after changing the paths, areas or spawns. The main layout generator includes the same maps. The [level definitions](packages/shared/src/content/span/meridian.ts) own the arrival points. The [waterworks catalogue](packages/shared/src/content/span/waterworks.ts) links entrances, local objects and the creature to the [case](packages/shared/src/content/span/quests/meridian.ts). Run `node --test packages/server/test/meridian.test.ts` to walk the complete trip with server actions.

## Mainland expansion order

| Stretch | What draws you off the road | MCorp facility and containment rule | Lasting local benefit |
| --- | --- | --- | --- |
| 1. Alderwick and the east bank | Village workbenches, orchard paths and an impossible bell | W1 Stillwater Works. Isolate both feeds, capture the echo, seal its tank | Inspection shortcut |
| 2. Saltmarsh west of the orchard | Eel weirs, a flooded chapel and a tide clock you can repair | S2 Weather relay. Triangulate a fogbank that steals place names before entering it | A marked low-tide crossing |
| 3. Ironcut beyond the pines | Quarry terraces, a scrap caravan and apprentice smelters | F3 Rolling mill. Redirect heat to separate a living casting from the line | Public furnace and freight stop |
| 4. The Narrows downstream | A floating market, rooftop gardens and rented augmentations | H4 Clinic. Match patients to their shadows during a blackout | Night ferry and a new medicine |
| 5. Crown Station and the corporate heights | Tram junction, arbitration hall and a vertical street of tiny shops | A5 Records. Recover the original property deed before the district is erased | Cross-city tram and access to MCorp archives |

Rows 2–5 are planned. Open Saltmarsh by extending the west bank first. Test the route both ways on foot before adding fast travel. As the city grows, run the tram from Ironcut through the Narrows to Crown Station. Keep alternate paths, resource sites and minor stories between the stops. Let the player see a tower long before they can afford to live in it.

## Acceptance checks for each stretch

Walk from the previous hub with an empty pack. Confirm there is a local source for every required supply, a safe route home after defeat and a readable entrance marker at phone scale. Check early attempts, a kill instead of capture, reconnects, repeat visits, and two players at different stages. Finish by checking that the surface reward saves a real trip or opens a useful activity.
