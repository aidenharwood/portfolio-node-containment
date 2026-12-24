# Containment Online

[The plan for New Meridian](NEW_MERIDIAN.md)

A browser-based, point-and-click sci-fi MMO about containment, set in the rain-slick company city of New Meridian.

**[Play New Meridian](https://containment.aidenharwood.uk/)**. You come ashore on a quiet pier with somebody else’s address sewn into your coat. Walk up to Exchange Square, where the whole city trades, then scan in at Block 12. Someone in the water grid has your identity. Gear up at the night market, cross the canal and re-contain the breach inside MCorp’s Stillwater Works. The Night Express runs to the Spill, where people rent out their sleep.

The world is fully 3D with a freely orbiting camera. You click to walk, hover for bubbles, right-click for every option, and train skills that level from XP. You carry a 28-slot inventory and an eleven-slot loadout.

[How the city should look](docs/visuals/README.md)

## Quick start

Requires **Node 24+**.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The Vite client proxies `/ws` to the game server on port 7420.

| Command             | What it does                                                   |
| ------------------- | -------------------------------------------------------------- |
| `npm run dev`       | Game server (auto-restart) and Vite client together             |
| `npm test`          | All unit and integration tests, using Node's built-in runner    |
| `npm run typecheck` | Strict TypeScript across all three packages                     |
| `npm run build`     | Production client bundle in `packages/client/dist`              |
| `npm start`         | Game server only; also serves the built client on port 7420     |

**Controls:**

- Left-click to walk or to do the default action. Hover anything interactive to see its bubble; right-click for every option.
- Drag, middle-drag or Q/E to rotate the camera. Use the arrow keys to tilt, scroll to zoom, and Home to reset.
- 1–8 (or F1–F8) switch the side panel tabs. M opens the world map. H toggles HD mode. Enter opens chat. Hotkeys are ignored while you are typing in a text field; Escape leaves the field.

Environment variables for the server: `GAME_SERVER_PORT` (default 7420), `DATABASE_PATH` (default `data/containment.sqlite`) and `CLIENT_DIST_PATH`. For the client dev server, `GAME_SERVER_URL` sets the proxy target.

## Developer sandbox

Listed accounts get a **Dev** button at the top of the screen (or press `` ` ``). It opens a sandbox: a separate copy of the city on the same server, where you can spawn items, people, creatures and objects and edit your skills. Real players never see it, and nothing in it is saved. A server restart wipes it.

Who gets it is a text file called `developers.txt` in the same folder as the database: `/data` in the container, `data` on your own machine. Put one sign-in username on each line. Anything after a `#` is a note.

On the cluster, with the namespace the game runs in:

```bash
kubectl exec deploy/portfolio-containment -- sh -c 'echo your_username >> /data/developers.txt'
```

On your own machine:

```bash
echo your_username >> data/developers.txt
```

The server reads the file every time it checks, so there is nothing to restart. Refresh the page to see the button. Taking a name out sends that developer back to the live world the next time they use the tools. List only usernames that are already registered. [How it is kept apart](ARCHITECTURE.md#developer-sandbox)

## What exists today

- **Auth:** scrypt-hashed passwords. Session tokens are stored as SHA-256 hashes and expire after 14 days. Failed logins are throttled.
- **Character creation:** cosmetic only. There are no classes or attributes, and everything is earned by training skills. A live 3D preview shows the character, and everything equipped appears on the body.
- **Combat:** server-authoritative and tick-based. Melee beats ranged, ranged beats psionic, and psionic beats melee. Creatures have aggro and leash ranges, loot and respawns, and can be footprinted 2×2. Bosses run data-driven encounters with telegraphs, summons, hazards, phases and enrage. Anomalous specimens can be **contained** instead of killed once you have worn them down and trained enough Containment.
- **Gathering and crafting:** gear and medicine are crafted from gathered stock. The refinery makes plating, the fabricator gear, the synthesiser medicine and the cooker food. There are six gear ladders: scrap, ferro, plasteel, duralloy, sinter and vault-glass.
- **Economy and services:** a bank of lockers, the player exchange, contracts and an outfitter each have a building facing Exchange Square, with every workbench up the road in the Commons. Daily and weekly contracts pay scrip, XP and commendations.
- **Crowds:** levels overflow into layers, combat is single-way outside multi-combat areas, everyone who damages a creature gets credit, and respawns speed up when a layer is busy.
- **New Meridian:** one continuous street level, walked end to end.
  - **Meridian Central:** Exchange Square and the halls that face it, the MCorp Registry, the Commons workshops, the Long Table and the riverside, on an island between the other two.
  - **Floodline:** Block 12, the night market, Rinse Row, Scrap Row and the Outfall, across two canal banks.
  - **The Spill:** Pillow Court's rented bunks, the implant stalls of the Cut and the monitor dump.
  - **Underground:** the W1 Stillwater Works and the C4 Sleep Clinic, each with its own containment rule.
- **Transit:** the Night Express runs on drawn track between three walled stations, and the riverbus crosses the canal.
- **Story:** *Unit Thirteen* opens the game: the board over Exchange Square counts one person too many as you walk in, and a scanner at Block 12 finds thirteen tenants where twelve live. *Above the Weld*, *Two Entries* and *Going Down* follow it to the flat on the roof, the Registry that has you down twice, and the lift that came looking for you. *The Last Passenger*, *Lost in the Wash* and *The Long Blink* follow the people around it.
- **Guidance:** one tracked quest draws a walking route, objective markers and a transit plan. The world map is fully charted.

## Repository layout

```
packages/
  shared/   Domain rules, content data and the network protocol. No I/O; both server and client import it.
  server/   Node game server: persistence, auth, world simulation, gameplay controllers.
  client/   Vite + Three.js client: screens, renderer, HUD.
scripts/    Dev tooling and the city's map generator (scripts/meridian)
```

Read [ARCHITECTURE.md](ARCHITECTURE.md) for how the pieces fit, and [CONTRIBUTING.md](CONTRIBUTING.md) for conventions and recipes, such as adding an item, an NPC, a quest or a district.
