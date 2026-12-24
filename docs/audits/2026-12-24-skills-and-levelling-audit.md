# Skills and levelling audit, 2026-12-24

Scope: the skill curve, everything that pays experience, and what each level gives. The target was a cap of 200, a curve shaped roughly like RuneScape's, and about ten hours for each skill.

Hours are for steady play, which is four fifths of what a tireless player would earn. They come from `packages/shared/test/pacingModel.ts`, checked against the real server on the shipped map by `packages/server/test/trainingPace.test.ts`. Nobody has played ten hours of it.

## What was wrong

1. **The cap was already 200, but out of reach.** Maxing one skill took 110 to 180 hours by the old model.
2. **The start was the slowest part to sit through.** Level 10 in a combat style took four to five hours.
3. **The model was wrong in two places.** It ignored the experience you earn gathering a recipe's own ingredients, so cooking looked much slower than it was. It also counted gathering at half speed, when a bot on the real server earned about twice what it said.
4. **Early Refining was the slowest band in the game,** at about half the pace of early Salvage.
5. **A scrap coat was the best Engineering training until level 30.** Two whole tiers of gear paid less.

## What changed

Each level now costs `10·level + 46·2^(level/30)` experience, 396,830 in all.

| Skill | 10 | 50 | 100 | 150 | 200 | 200 before |
| - | - | - | - | - | - | - |
| Close Quarters | 8m | 54m | 2.3h | 4.7h | 9.1h | 125h |
| Marksmanship | 10m | 1.1h | 2.7h | 5.3h | 10.1h | 140h |
| Psionics | 9m | 1.0h | 2.5h | 5.0h | 9.5h | 132h |
| Salvage | 5m | 41m | 2.0h | 4.6h | 10.1h | 176h |
| Biochemistry | 4m | 38m | 1.8h | 4.3h | 9.6h | 113h |
| Refining | 5m | 40m | 1.9h | 4.5h | 10.0h | 163h |
| Engineering | 5m | 45m | 2.0h | 4.6h | 10.0h | 138h |

"Before" uses the old model with its cooking mistake fixed and its half-speed gathering left in, so the professions were really somewhat quicker than it says.

- **Fortitude** has no training of its own. It earns half of what every style earns, so it stands at 158 when the first style reaches 200, and reaches 200 with the second.
- **Kills** pay 1 experience for each point of damage and a bonus at the end. A creature of your own level is worth a little over half a level.
- **Gathering** pays ten times what it did. **Recipes** at one level now pay about the same for the time they take, whichever you pick.
- **Quests** pay two levels at the level they are recommended for, where they paid a third of one.
- **Saved operatives keep every level,** with the same progress to the next one. They are converted once, when they are next loaded.

## What is still wrong, worst first

### S1. Everything unlocks in the first hour

The last recipe is at 54, and the last node and the last set of gear are at 50. A profession gets there in about 45 minutes and a combat style in about an hour. The other nine hours unlock nothing until the mastery mantle at 200.

The faster curve makes this plainer than it was. Three ways to fix it:

- **Spread what exists over the whole range.** Scrap at 1, then Ferro at 35, Plasteel at 75, Duralloy at 110, Sinter at 145 and Vault Glass at 180, with nodes, recipes and creatures moved to match. No new content, but every level gate and every creature's numbers move, and saved operatives would hold gear they can no longer put on.
- **Add tiers above 50.** This keeps what players have, and is the most work. The [November audit](2026-11-23-progression-audit.md) put it at about one region for every ten levels.
- **Add small rewards between the gates,** such as faster gathering, a chance at double yield or cheaper crafts every 10 levels. This is the cheapest, and it works with either of the others.

### S2. Nothing can stand up to a high level

Combat numbers grow with level for ever, and the creatures stop at 50. The Landlord takes 100 seconds and 44% of your integrity at Close Quarters 100, and half a minute and 8% at 200. Spreading creature levels with S1 fixes this too.

### S3. Fighting your own level is still a mistake

This is B2 in the [earlier audit](2026-12-24-boring-or-overwhelming-audit.md), and the new curve does not change it. Up to about level 30 a creature near your level pays half to nine tenths of the best target. At 40 and 50 it pays a quarter to a half.

### S4. Six gear tiers in an hour

A new set every ten minutes feels good, but each one is outgrown almost as soon as it is made. S1 decides this one too.
