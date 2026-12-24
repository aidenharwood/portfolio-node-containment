# Skills and levelling audit, 2026-12-24

Scope: the skill curve, everything that pays experience, and what each level gives. The target was a cap of 100 and a curve shaped roughly like RuneScape's, with about a minute for the first level and an hour for the last.

Hours are for steady play, which is four fifths of what a tireless player would earn. They come from `packages/shared/test/pacingModel.ts`, checked against the real server on the shipped map by `packages/server/test/trainingPace.test.ts`. Nobody has played ten hours of it.

## What was wrong

1. **The cap was 200 and out of reach.** Maxing one skill took 110 to 180 hours.
2. **The start was the slowest part to sit through.** Level 10 in a combat style took four to five hours.
3. **The model was wrong in two places.** It ignored the experience you earn gathering a recipe's own ingredients, so cooking looked much slower than it was. It also counted gathering at half speed, when a bot on the real server earned about twice what it said.
4. **Early Refining was the slowest band in the game,** at about half the pace of early Salvage.
5. **A scrap coat was the best Engineering training until level 30.** Two whole tiers of gear paid less.

## What changed

Each level now costs `130 + 10·level + 39,500·2^((level − 99)/6)` experience, 424,366 in all. The first 60 levels take a minute or two each, then the cost doubles about every 6 levels.

| Skill | First level | To 10 | To 50 | To 75 | To 90 | To 100 | Last level |
| - | - | - | - | - | - | - | - |
| Close Quarters | 1.0m | 10m | 56m | 1.9h | 4.6h | 10.6h | 56m |
| Marksmanship | 1.4m | 12m | 1.1h | 2.2h | 5.1h | 11.7h | 61m |
| Psionics | 1.4m | 11m | 1.0h | 2.1h | 4.8h | 10.9h | 57m |
| Salvage | 1.0m | 9m | 52m | 1.8h | 4.5h | 10.9h | 60m |
| Biochemistry | 0.6m | 7m | 47m | 1.7h | 4.2h | 10.3h | 57m |
| Refining | 0.9m | 9m | 50m | 1.8h | 4.4h | 10.8h | 60m |
| Engineering | 0.8m | 9m | 56m | 1.9h | 4.5h | 10.8h | 59m |

- **Fortitude** has no training of its own. It earns half of what every style earns, so it stands at 92 when the first style reaches 100, and reaches 100 with the second.
- **Kills** pay 1 experience for each point of damage and a bonus at the end. A creature of your own level is worth between a third and two thirds of a level.
- **Gathering** pays ten times what it did. **Recipes** at one level now pay about the same for the time they take, whichever you pick.
- **Quests** pay two levels at the level they are recommended for, where they paid a third of one.
- **Saved operatives keep every level up to 100,** with the same progress to the next one. They are converted once, when they are next loaded. Anyone past 100 comes back at 100.

## What is still wrong, worst first

### S1. Everything unlocks in the first hour

The last recipe is at 54, and the last node and the last set of gear are at 50. Every skill gets there in about an hour. The other ten hours unlock nothing until the mastery mantle at 100.

Moving the gear tiers out along the curve would fix it with no new content:

| Tier | Now | Moved | Reached after about |
| - | - | - | - |
| Scrap | 1 | 1 | |
| Ferro | 10 | 20 | 20m |
| Plasteel | 20 | 40 | 40m |
| Duralloy | 30 | 60 | 1.2h |
| Sinter | 40 | 75 | 1.9h |
| Vault Glass | 50 | 90 | 4.5h |

Nodes, recipes and creatures would move with them, so every creature's numbers need another look, and a saved operative could hold gear they can no longer put on.

### S2. Fighting your own level is still a mistake

This is B2 in the [earlier audit](2026-12-24-boring-or-overwhelming-audit.md), and the new curve does not change it. Up to level 30 a creature near your level pays between two fifths and nine tenths of the best target. At 40 and 50 it pays a quarter to two fifths. Creature levels moved out with S1 could be tuned for this at the same time.

### S3. Little is left to fight at the top

Creatures stop at 50 while players go on to 100. The Landlord still takes two minutes and a third of your integrity at Close Quarters 100, so he is a fight, but the next strongest thing is an ordinary creature. S1 fixes this too.
