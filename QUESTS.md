# Quest guide

Read this before you add or change a quest. It says how quests work in New Meridian, what each one unlocks and how the long story fits together. [WORLD_DESIGN.md](WORLD_DESIGN.md) covers the places, and [CONTRIBUTING.md](CONTRIBUTING.md) covers the files.

## The shape of the game

1. **Reception teaches the game.** A new operative starts in a sealed MCorp building, meets one instructor for each system and leaves through a door that only opens outwards. Nothing in there belongs to the city's stories.
2. **Then the city is open.** Eight starter quests need nothing but Reception. They can be done in any order and nobody pushes one first.
3. **Quests open the good places.** The way into a dangerous floor, a sealed site or a faster route is a story, never a level check alone.
4. **The silly ones matter later.** The long story leans on people the player met in the starter quests, and on small jokes about one place too many.

## Rules

- **One idea a quest.** Say it in a sentence somebody would repeat. "A washing machine goes on strike." "Suri has four toothbrushes and three flatmates."
- **Tone goes from daft to serious with the tier.** A novice quest is a joke with a kind ending. A master quest may be sad, and is still allowed one good joke.
- **Every quest asks for something different.** Use a puzzle, a search, a fight, a piece of work or a choice. Two quests in a row never have the same middle.
- **Puzzles are solved by reading.** The clue is in the words of somebody the quest has already sent you to. A wrong answer is funny and costs nothing.
- **Requirements are shown before the start.** Skills, quests, quest points and things to bring are all in the journal. Nothing is sprung on a player half way.
- **A quest changes something.** Somebody talks differently afterwards, and the player can do or reach something new.
- **Choices are remembered.** They change what people say and never lock a reward away.
- **Nobody is stuck.** Every quest item can be had again, every step can be found from the map and every locked place has a way out. A hand-in says how many of what, because another quest may have used them up.

## Tiers

| Tier | Quest points | Steps | What it is |
| ---- | ------------ | ----- | ---------- |
| Novice | 1 | 3 to 6 | A favour, a walk and a joke. No skill needed |
| Intermediate | 2 | 6 to 9 | Needs a skill or two around level 10 to 15 |
| Experienced | 3 | 7 to 10 | Needs combat in the twenties and earlier quests |
| Master | 4 | 8 to 12 | Needs a good part of the journal done |
| Grandmaster | 5 | 9 or more | One quest, the end of the story |

## Locks

A `PlaceLock` (`content/meridian/locks.ts`) closes one or more areas until its conditions hold, usually a flag that a quest step sets. The server checks it wherever somebody climbs or rides in, and the route planner leaves the place out. Going out is never locked. A lock says in its refusal who to talk to, and it opens at the step that first sends people there, not at the end.

| Place | Opened by |
| ----- | --------- |
| MCorp Relay, Levels 2 to 4 | The Fourth Toothbrush |
| Registry count room | The Fourth Toothbrush |
| Customs House, Holding | Good Dog |
| Quayside, Level 4 and roof | Something on the Balcony |
| C4 Sleep Clinic, underground | Somebody Else's Dream |
| The Bright Room, Sim den and roof | One More Go |
| W1 Stillwater Works, and Pump Tower from Level 3 up | Clocking Off |
| Cold Store, Bunk loft | Block Seven |
| Slip House, Evictions and roof | Complaints Go to Six |
| MCorp Relay, Records and Transmitter | Complaints Go to Six |
| MCorp Relay, roof (the Landlord) | Vacant Possession |

Open from the start, for training: Block 12, Court 36, Bolt House, Customs impound, Toll House, Canal Court, Screen Works, Pillow House, Scrap Row, the Outfall and the Monitor Dump.

## The quests

### Reception

**Proof of Existence** (tutorial). MCorp fished you out of the river and cannot let you into the city until a form says you exist. Seven instructors, seven stamps: talking and walking, gathering and cooking, the workshop, medicine, the three ways to fight, money and lockers, and the journal. The last door leads to the boat for Riverside.

### Odd jobs (novice)

| Quest | Giver | The idea | Leaves behind |
| ----- | ----- | -------- | ------------- |
| One Place Extra | Baptiste, the Long Table | The guest who never comes has sent a menu | Glowpot and eel pie at every Night Cup |
| Thirteen Left Shoes | Jo, Exchange Square | Left footprints lead to a vending machine that wants to meet its customers | Poultices in every vending machine, and an odd boot |
| Delicates | Mina, Rinse Row | The washing machine is on strike and has written its demands down | Night Patches at Patch Works |
| Pea Season | Kez, the Spill | The knocker-up has hurt his arm. Three sleepers, one early tram | The way into Somebody Else's Dream |
| Return to Sender | Ivo, Dispatch | Four parcels addressed by description only | The inspection line between Block 12 and W1 |
| Bring Back the Bowl | Mother Oh, Canal Court | The soup is free, the bowls are not, and something on Scrap Row has them | A free bowl of soup that heals you |
| The River Comes In | Lio, Exchange Square | A song has lost its middle. Three people each know one line | The way into The Third Boat |
| The Late Mr Halden | Halden, Halden House | He has had a letter to say he is dead, and there is a fee | The way into The Fourth Toothbrush, and a coat at Perl’s |

### City works (intermediate and experienced)

| Quest | Giver | Needs | The idea |
| ----- | ----- | ----- | -------- |
| Good Dog | Hask, Bolt House | Refining 10 | A guard hound comes in every night to be weighed. Its contract ran out nine years ago |
| Something on the Balcony | Mae, Quayside | Biochemistry 12 | A plant that turned up by itself has learned to knock |
| The Third Boat | Isk, Harbour Watch | Salvage 15, The River Comes In | Three boats on the radar and two in the river. The third keeps a timetable |
| Somebody Else's Dream | Oriel, C4 ward | Combat 12, Pea Season | Somebody is renting his dream and moving the furniture |
| One More Go | Quill, the Bright Room | Combat 20, Refining 15 | The lad on machine nine has not lost in eleven weeks |
| Clocking Off | Emme, Pump Tower | Combat 25, Refining 20, 5 quest points | The steam in the pipes is a night crew that was never signed off |

### The Landlord (the long story)

| Quest | Tier | Giver | Needs |
| ----- | ---- | ----- | ----- |
| The Fourth Toothbrush | Intermediate | Suri, Halden House | The Late Mr Halden |
| Block Seven | Experienced | Fenn, Exchange Square | The Fourth Toothbrush, combat 22, 8 quest points |
| Complaints Go to Six | Master | Tove, MCorp Relay | Block Seven, Somebody Else's Dream, One Place Extra, Thirteen Left Shoes, combat 35, 16 quest points |
| Vacant Possession | Grandmaster | Fenn, Exchange Square | Complaints Go to Six, Clocking Off, combat 45, Refining 35, 24 quest points |

**What is really going on.** In New Meridian rent can be paid in money or in being remembered. When a tenant falls behind, the Relay takes the name. The line is scraped out of the register and out of everybody's head, and the rent goes down. The city half remembers anyway. It lays one place too many, hangs one strap too many and keeps a fourth toothbrush.

**The Fourth Toothbrush** gives one name back: Teo Adair, who cleaned trams and sang badly. **Block Seven** finds a whole building nobody can count, and a tenants' committee that has been in session since it came down. **Complaints Go to Six** takes the player's own name, and only the people from the odd jobs still keep a place for them. **Vacant Possession** goes up to the roof.

The Landlord was Gideon Marsh, caretaker of Block 7. In the winter of the flood he stood guarantor for every lease in the city so that nobody could be put out. No one wrote down when it would end. He has been paying ever since with the only thing he was offered, and it has cost him his own name. The player can write it back in or strike it out.

## Writing one

1. Put the quest and its dialogue in one file in `content/meridian/quests/` and list it in `index.ts`.
2. Give it a `tier`, a `recommendedLevel` if it has a fight, `needs` for things to bring and `unlocks` for what it opens.
3. Gate the offer with `offerRequires` and with the same conditions on the dialogue entry. The journal reads both.
4. Do not use `oncePerCharacter` on a quest object. Gate it with `questActive` and a `stepId`, so that a repeated step can never find it spent.
5. Run `npm test`. `questRuns.test.ts` plays every quest from start to finish on a real server, through the real dialogue, and fails if a step cannot be done.
