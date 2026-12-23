# Questline and theme audit, 2026-12-23

Scope: all 6 quests (49 steps), compared with the world they are set in: 68 placed people, 29 creatures, 68 contracts, the signs and objects, every district and storey, `NEW_MERIDIAN.md` and `WORLD_DESIGN.md`. Counts and positions come from scripts run against `GAME_CONTENT`. Nothing was played live, and no game content was changed.

`2026-11-23-quests-audit.md` describes the retired world. None of it applies to New Meridian.

## Verdict

**The quests belong to this world. The main story stops before it answers its own question.** Voice, humour and images match almost everywhere, and the side quests are the best fit of all. The trouble is in the main line:

1. It asks who the thirteenth tenant is, and never says. It ends at level 14, while its named villain waits at level 50 with no quest.
2. The city holds at least nine clues about your double that no quest picks up.
3. After Unit Thirteen the main line drops containment, which is what the game is about.
4. A few lines contradict the map or each other. Most came from the city growing after the quests were written: Central was added on 23 December, the main sequels on the 22nd.

## The questline

| Quest | Line | Level | Steps | What it is about |
| - | - | - | - | - |
| Unit Thirteen | main | start | 28 | You are counted twice. Something in the water has your voice |
| Above the Weld | main | 4 | 6 | A flat, a lease and twelve payments, all signed by you |
| Going Down | main | 14 | 3 | The lift comes looking for its thirteenth passenger |
| The Last Passenger | side | 2 | 4 | A child MCorp sank with a recording booth |
| Lost in the Wash | side | 1 | 3 | A man whose voice MCorp has locked |
| The Long Blink | side | 3 | 5 | A woman who sold a night's sleep and is stuck in it |

## Theme by theme

The columns are the ideas the world keeps returning to.

| Quest | Existing is a record | The company owns you | One too many | Containment with a rule | Ordinary work, disturbed | The city changes after |
| - | - | - | - | - | - | - |
| Unit Thirteen | Strong | Light | Strong | Strong | Strong, then thin in steps 8–17 | Strong |
| Above the Weld | Strong | Strong | Strong | **None** | Some | Some |
| Going Down | Some | Some | Strong | **Told, not played** | Some | Strong |
| The Last Passenger | Strong | Light | Strong | Strong: the choice is broadcast or seal | Strong | Half: see F4 |
| Lost in the Wash | Light | Strong | None | None | Strongest | Strong |
| The Long Blink | Light | Strongest | None | Strongest | Strong | Strong |

What works, and should be the model for new quests:

- **The Long Blink** is the best match. Rented sleep is the Spill's industry, C4 has its own rule (45 seconds between relays), and Nell, Kez, the lift and the dispensary all change afterwards.
- **Lost in the Wash** is the best example of "everyday first": a small job, a family, and a deckhand who sings from then on.
- **The hand-washing thread.** Nia's offer (somebody washes their hands at two), the roof tank (its meter starts at two) and the bed in Unit 13 (you dream of washing your hands) suggest that you are the double, without saying it.

## Findings: story

### F1. The main story has no ending

*Above the Weld* names the Landlord as guarantor and puts him at the top of the relay. No quest goes there. The only thing that does is a weekly contract, Rent Strike. After *Going Down* the tracker has no main quest to suggest.

There is a hole in the middle too. Quest rewards alone bring you to combat level 3 by the end of *Above the Weld*, side quests included, and *Going Down* opens at 12. The rest has to come from fighting, with nothing in the main story to carry it.

### F2. The city knows more than the quests do

These are all in the game, all point at your double, and none is part of a quest:

| Who or what | Where | What it says |
| - | - | - |
| Noll | Registry, count room | Same person, two entries. He must strike one out and does not know which is you |
| Register of persons | Registry | Unit 13 twice, in the same hand: ARRIVED and HOME |
| Ivo | Dispatch | Thirteen parcels returned this month, all addressed to you |
| Sample case | Outfall | "Deliver Unit 13 to W1. Do not let it see your face." |
| Jo | Exchange Square | Your footprints turned up last week |
| Ren | Block 12, Level 3 | Thirteen bowls to wash since last month |
| Vale | W1 Headhouse | "If you meet somebody with your walk, take the stairs" |
| Wynn | Contract House | Leave alone any contract signed in your handwriting |
| City guide | Exchange Square | A second dot, a little way behind yours |

The Registry matters most. The premise is an agency that decides whether a person exists. Its building stands in the middle of the city, and no quest enters it. Central hosts 3 of the 49 steps and nobody there offers a quest.

### F3. The answer to the mystery is an ordinary monster

Nia concludes that "the thirteenth tenant is a signature". But four creatures called **Thirteenth Tenant**, designated B12-013, live on Quayside Level 4 at level 32. They respawn, drop your coat, and have no link to the story.

The Headcount contract then pays you to remove them: "Quayside has more tenants than keys again. Correct the register." You are the surplus tenant. It is the sharpest irony in the game, and no quest notices it.

### F4. Containment and consequence fade out

- **Going Down** says "put it back in its shaft", but the objective is to kill it. The Knocker cannot be contained. Its description says somebody is still inside, and nobody in the quest mentions them.
- 2 of the 9 creatures that can be contained are used by quests. 22 of 29 creatures appear in none.
- The game has one story choice, in *The Last Passenger*. Max and Uma react to it. Rae, whose platform it happens on, and Jin, who gave you the tape, never do.
- 54 of 68 people have a single line for the whole game. Sol and Bo say nothing new once W1 is sealed.

### F5. MCorp never pushes back

The setting is a surveillance state, but in the quests everyone with an MCorp job (Sol, Jin, Rae) simply helps. Jin hands over evidence when asked. No quest has you refused, billed, watched or caught. That menace exists only in descriptions and contracts.

### F6. Ten steps of lessons stop the mystery

Steps 8–17 of *Unit Thirteen* (kit to contracts) teach equipment, gathering, crafting, food and contracts. They carry no story. Step 17 even sends you into Dispatch, where Ivo is holding thirteen parcels addressed to you, and asks you only to read the terminal.

### F7. The quests stay near the ground

The storeys have 79 named areas, 38 of them hostile. Quests visit 4, all in Block 12 and the relay. The Spill has one quest. Contracts cover every creature upstairs, so there is something to do, but no story.

## Findings: contradictions

| # | What is wrong | Where | Suggested fix |
| - | - | - | - |
| C1 | *The Long Blink* says the clinic is "at the west end of Floodline's north bridge". It is in the Spill, and Floodline's north bridge now leads to Central | `quests/longBlink.ts:14` | "In the Spill, across Central. Take the north bridge west from Station Walk" |
| C2 | Block 12 has one lift shaft and two lifts. You ride the lobby lift to Level 4 while the same lift is loose on the roof with "no car behind" its doors | `objects.ts:98`, `upperFloors.ts:124`, `people.ts:38` | Have Odile say MCorp hung a new car below the weld, and call the Knocker the old one |
| C3 | Mina says nobody can serve you until a scanner says you exist. Three steps later you open a locker and use the exchange, still unscanned | `quests/unitThirteen.ts:237` and `:42` | Keep it and make it a clue: the locker already knows your hand |
| C4 | Tove says nobody has come back from complaining on six. Nia says nobody has ever gone up to complain | `people.ts:44`, `quests/aboveTheWeld.ts` (report) | Nia: "Nobody who went up to complain has come down" |
| C5 | Kez says the clinic "went dark". Its reception is open and buying sleep | `people.ts:131` | "Since Bed 08 stopped waking up" |
| C6 | Nia and Odile date your double to the night you arrived. Ren says last month and Jo last week, and the rent goes back a year | `quests/unitThirteen.ts`, `quests/goingDown.ts`, `people.ts` | Decide on one: the lease ran for a year, somebody moved in last month, the light came on that night |
| C7 | Two locked lifts name quests by title ("Finish Unit Thirteen", "after The Long Blink") | `spill.ts:73`, `:87` | Say what must happen in the world |
| C8 | Pax, the crane driver, is written but never placed. The Quayside Level 2 plan has no `@` for them to stand on | `scripts/meridian/eastBank.ts:341` | Add the `@` and regenerate |
| C9 | *Going Down* is gated by combat level on the offer. `CONTRIBUTING.md` asks for a `reach` objective on the first step. The tracker sends you to Odile, who turns you away until level 12 | `quests/goingDown.ts:49` | Move the gate into a first step |
| C10 | The plan puts the MCorp registry in Crown Heights, but it is built in Central. The README's story section leaves out both main sequels | `NEW_MERIDIAN.md:150`, `README.md:74` | Update both |

Every other direction in the quest journals was checked against the map and is right.

## What to do, in order

| | Change | Fixes | Size |
| - | - | - | - |
| 1 | Correct C1 to C10 | Contradictions | S |
| 2 | Add Ivo as a talk objective to step 17, and give Rae, Jin, Sol and Bo a line for afterwards | F4, F6 | S |
| 3 | Let the Knocker be contained or ended, with a line from Odile for each. The quest engine already supports this (`either` and `outcomes`); the creature needs a containment profile | F4 | S |
| 4 | Write a main quest at about level 8, set in the Registry: collect Ivo's parcels, Jo's notebook and the slip from the Outfall, then tell Noll which entry to strike out, ARRIVED or HOME | F1, F2, F5 | M |
| 5 | Carry the main story to the Landlord in two or three quests, through places the contracts already use: Quayside (32), Slip House evictions (35), relay Records (38) and the relay roof (50). Give the Thirteenth Tenant its meeting with you there | F1, F3, F7 | L |

Item 4 does the most for the theme. It gives Central its first quest, fills half the level gap, makes MCorp's paperwork the threat, and gives the main story its first choice. It needs no new engine code.
