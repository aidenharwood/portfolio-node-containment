# New Meridian

MCorp runs the water, the trams and the agency that decides whether a person exists. In Block 12, twelve flats share a ration scanner. Tonight it recognises thirteen tenants. The last one has your eyes.

[Play New Meridian](https://containment.aidenharwood.uk/)

![Floodline at street level](docs/visuals/meridian/street.webp)

## A city you can cross on foot

Use the old-school MMO rhythm of walking to work, picking up a rumour, learning a trade and finding a dangerous entrance around the corner. The streets belong to a surveillance state. Give every district an everyday industry, people making a living from it and a failure of containment that changes daily life.

* Make the destination visible before the player gets there. A red scanner marks ration access, illuminated transit boards mark routes and twin red bars mark quarantine. At phone scale, colour and silhouette should work without reading the lettering.
* Keep the short trip home interesting. Put lockers, workbenches and traders on foot routes. Leave room for shortcuts, salvage, overheard stories and a wrong turn that pays off.
* Every facility has a physical entrance, a local symptom, a rule players can learn and a lasting reward on the surface. Keep escape lifts open. Personal seals and shared creatures let two people solve the same case at different times.
* Use connected streets for adjacent neighbourhoods. Trams shorten long journeys and meet at transfer platforms. Players should be able to name the shops they miss by taking the train.

## Playable now · Floodline

The first 96 × 80 district covers two canal banks. Block 12 has pod housing, a night food counter, a prosthetics shop, hydroponics and a disconnected emergency phone. Scrap Row and the contaminated outfall are dangerous. Two bridges keep the direct walk to W1 clear of both. The east bank houses an MCorp water plant with an unlisted floor below it.

```text
       Night Express ⇄ Lantern Quay                  W1 · Stillwater Works
             │                                              Wet Well
          Clinic ─────── North bridge ── W1 airlock           │
             │          Scrap Row           │        Filters ─┼─ Turbines
    Block 12 scanner ── RIG                 │                │
       Eel Express ───── South bridge ──────┤             Intake lift
             │                           Outfall
Rinse Row ─ Riverbus ⇄ Bellwater Lock
```

**Unit Thirteen** begins at the red retinal scanner. Follow Dr Nia’s tip to Bo, salvage hardware, fabricate protection, synthesise medicine and prepare a meal with Uma. Learn storage and contracts before crossing the canal. Inside W1, switch weapons, study the riot frames and report to Sol. Isolate both water feeds, capture a Pipe Mimic alive and seal the pressure vessel. Killing a mimic alone leaves the breach open.

Return to Block 12 and run the same scan again. The tenant count changes. Nia unlocks a permanent inspection shuttle between the scanner and the airlock. The investigation continues by riverbus to Tug 41 and the exchange and tram lesson at Lantern Quay. The Night Express also runs directly from north Floodline to the quay.

**Street trading** works from the pavement. Tap EEL for raw provisions at Uma’s prices or look for the steaming CUP sign for a hot meal. The BOLT conveyor buys materials and sells parts. Bo and his RIG garage will take equipment too. The MED kiosks undercut the pink dose dispensers. Completing Unit Thirteen adds smoked eel to EEL and grip tincture to the dispensers.

**Rinse Row** lies west of the riverbus. Follow Pip from EEL to the pink WASH sign or take the pier walk past PATCH. Read the tags on the apron rails. The patch machine takes rag bundles for wire and plating. Gus walks between the tram and the clinic, and Inez checks the east bank meters.

**Lost in the Wash** opens after Unit Thirteen. Ask Mina at WASH about her brother’s coat. Listen to the drum and the pier call box in either order, then try the shift call on Dew’s voice lock. Return to Mina to unlock heated Night Patches for two rag bundles each. A level 5 biochemist can also synthesise one from a rag bundle, trace dust and greens. Visit Dew again after the case and try joining in at the call box.

**The Last Passenger** opens after Unit Thirteen. Find Max west of the scanner, answer the disconnected hotline, then check a child’s ticket with Rae at the station and Jin at the W1 perimeter. Decide whether to play the recording in public or seal it. Max remembers your choice. Either ending adds Glowpot to the Night Cup menu.

| W1 quarantine entrance | Containment vessel |
| --- | --- |
| ![MCorp airlock](docs/visuals/meridian/airlock.webp) | ![W1 pressure vessel](docs/visuals/meridian/wet-well.webp) |

Four cargo launches circle Floodline between the channel markers. The far bank and moving vessels are scenery. Board the riverbus at the south pier to travel.

The Outer Reach is the pre-existing coast, accessible during city construction. Retired surface locations resume at Block 12. Existing waterworks quest steps, personal seals, equipment, skills and coast progress carry over. New Meridian is the only world, so old `?world=` links all open it. Its operatives and orders are stored in the `breakwater_characters` and `breakwater_orders` tables. The `characters`, `market_orders` and `kitefall` tables hold saves from the retired Span and Kitefall worlds; nothing reads them, and no migration drops them.

## Playable now · The Spill

Walk west from Floodline. The north footbridge leads to the watching eye above C4 Sleep Clinic. The south bridge leads to the Cut. The Night Express stops behind Pillow Court once you have found the station on foot.

```text
        The Spill Station  ⇄  Floodline Station  ⇄  Lantern Quay
                 │
Pillow Court ────┼── C4 Sleep Clinic ──── North bridge
    │            │        │
Shared kitchens ─┴──── The Cut ────────── South bridge
                          │
                     Monitor Dump
```

**Pillow Court** rents bunks by the shift. Read the rent clocks, visit Auntie Viv behind the kitchens and find out how Kez makes a living with a bag of peas. Scrapped monitors and live traces collect on the dangerous south deck.

**The Cut** sells implants without serial numbers. Visit Ro at PIN for a Steady Pin (+2 accuracy) or Jax at LOOP for a Quiet Loop (+2 cognitive ward). Trade with either the dealer or the booth. Each costs 32 scrip. At Engineering 4, use the fabricator opposite the stalls to make either implant from scrap plating, two copper wire and trace dust.

**The Long Blink** opens after Unit Thirteen. Talk to Nell beneath the SLEEP sign. Check Bed 08’s file in Admissions, then carry her last waking memory through Pulse, Voice and Sight. Each transfer gives you 45 seconds. A blackout, an early exit or a disconnect resets the circuit. The emergency lift remains open. Capture a Borrowed Blink alive, seal the bed and return to Nell.

Clearing C4 opens the linen lift between the clinic and the Cut. The night dispensary stocks Wake Strips, which restore 4 integrity and give +3 cognitive ward for three minutes. You can also synthesise them at Biochemistry 6.

## Planned districts

| District | Walk there for | Facility and containment rule | Lasting reward |
| --- | --- | --- | --- |
| Furnace Mile, beyond the outfall | Shift change, drone breaking, rail freight and component foundries | F2 Induction Hall. De-energise a moving machine in the order its workers disappeared | Reopened freight bridge and alloy recipes |
| Meridian Central | Market exchange, courier routes and a tram interchange | T0 Platform Zero. Identify the extra train from its impossible timetable and seal it empty | Cross-city transfer and lost freight |
| Crown Heights | Corporate arcologies, biometric gates and the MCorp registry | A5 Records. Reconcile two versions of a resident before the older one is deleted | Registry access and the source of Unit 13’s lease |

Next, extend the east bank beyond the outfall to Furnace Mile.

## Building and checking the district

Edit [the district generator](scripts/span/meridian.ts) and run `node scripts/span/writeMeridian.ts`. Run `node scripts/span/cutSquares.ts` to regenerate the index when adding a district or floor. The [levels](packages/shared/src/content/span/meridian.ts) own arrivals. The [object catalogue](packages/shared/src/content/span/waterworks.ts) links the [case](packages/shared/src/content/span/quests/meridian.ts) to the [street models](packages/client/src/render/models/meridianModels.ts) and [surface materials](packages/client/src/render/world/floodlineGround.ts).

Run `node --test packages/server/test/{meridian,meridianMarket,rinseRow,spill}.test.ts` for the empty-pack case and the tram round trip. Check early entry, defeat, reconnects, repeat visits and a second operative’s independent seal. On a phone, check scanner selection, map pins and the W1 entrance at default zoom.
