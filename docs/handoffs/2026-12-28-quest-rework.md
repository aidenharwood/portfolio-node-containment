# Handoff: the quest rework

Written 2026-12-28, on the branch `quest-rework`. The owner asked for every quest to be redone the way Old School RuneScape does it, and chose: a sealed tutorial site, all-new stories, quests that lock existing areas, and the full set at once. [QUESTS.md](../../QUESTS.md) holds the design, the rules and the list.

## What changed

- **Reception** (`scripts/meridian/reception.ts`) is where new characters start. Seven rooms, one lesson each, and a boat out to Riverside.
- **Nineteen quests** in `content/meridian/quests/`: the tutorial, eight novice, six longer jobs and the four-part Landlord story, worth 36 quest points. The seven old ones are gone.
- **Place locks** (`content/meridian/locks.ts`) close twelve sets of floors and sites. Going down is never refused.
- **W1** now holds a calm night crew at level 26 and its foreman at 28, so the best salvage in the city can still be worked in peace. The Cold Store has a new boss, the Chair, at 30.
- **The journal** shows quest points, tiers, things to bring, what a quest opens and the steps already done. A card announces each finished quest.
- **Talking** counts only for the quest whose lines were heard. Rewards that do not fit in the pack go to the locker.

## How it is checked

- `questRuns.test.ts` plays all nineteen on a real server through the real dialogue, with the first answer to everything and again with the last.
- `placeLocks`, `reception`, `questRewards`, `sharedConversations` and `savedQuestSteps` cover the edges. `findQuestIssues` runs at boot.
- Looked at in the running game: character creation, the first two rooms of Reception, Exchange Square, the quest window, the finish card, and Reception and the journal at phone size. The other sites and the later quests were only played by the tests.

## Saves

Anybody who ever finished a quest skips Reception and keeps their place. Anybody who never did starts in Reception with what they carry. Points from the old quests are gone, and so is open access to the locked floors.

## Open

- Nobody has played the later quests by hand. The tone, the pace between fights and the walks between steps are unjudged.
- The pictures in `NEW_MERIDIAN.md` are from before Reception.
- `sandbox.test.ts` still fails on Windows on a path separator, as it did before.
- The removal of Hazard Shielding came from another session and is not part of this branch's commits.
