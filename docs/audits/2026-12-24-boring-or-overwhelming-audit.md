# Boring or overwhelming? An audit, 2026-12-24

Scope: everything left after Containment, Research, the bestiary and contracts were taken out: 8 skills, 7 quests, 29 creatures, 253 items, 207 recipes, 13 shops, 69 people and the screens a new player meets first.

Times come from the model the balance tests use (`packages/shared/test/pacingModel.ts`), which assumes steady play in matching gear. Text, objects and menus were counted from the content. The opening screen, map, fabricator and exchange were looked at in the running game. Nobody has played it for hours, so treat the times as estimates.

**Since then:** item 1 is done (2026-12-24). The fabricator opens on about a dozen patterns, the map on stations, services and shops, and the exchange on your own orders, and the opening quest no longer sends anyone to the exchange. That settles O1, O4 and O7. Each medicine and kit now raises one skill, which takes the overlap out of O5. The skill curve was rebuilt the same day ([audit](2026-12-24-skills-and-levelling-audit.md)), which settles B4 and replaces the hours and kill counts in B1, B3 and B6. Everything below describes the game as it was before.

## Verdict

**The game is overwhelming in its menus and boring in its fights.** It gives a level 1 player 160 patterns to read and one button to press. Most of the choices on offer are the same choice in a different size, and the thing players will do most, fighting, asks nothing of them.

The city itself does neither. The opening view is calm, the first quest walks you about three minutes in total, and falling in a fight costs only the walk back.

## Boring, worst first

### B1. Fights play themselves

- 27 of the 29 creatures have no moves. They differ in numbers and in attack style. Only the Knocker and the Landlord do anything you have to react to.
- You click once and wait 20 to 35 seconds. Eating is the only other decision.
- It takes about 670 kills to reach level 10 with one style, and about 3,200 to reach 50.
- The three combat skills and Fortitude unlock nothing except permission to wear the next set, every 10 levels, 4 to 5 hours apart.

### B2. Fighting your own level is a mistake

| Your level | Best thing to fight (melee) | What a creature near your level pays by comparison |
| - | - | - |
| 20 | Arrears Frame, level 14 | 77% |
| 30 | Repo Hound, level 23 | 72% |
| 40 | Repo Hound, level 23 | 34% |
| 50 | Rebar Brute, level 29 | 27% |

Ranged is the same or worse, and psionics falls to about half. The Repo Hound stays the best target for 19 levels in a row. The most dangerous and most interesting creatures are the ones it pays to avoid.

### B3. Nothing points anywhere after level 14

- The last quest is recommended for level 14. Combat level 20 takes about 10 hours and 50 about 24.
- Quests name 9 of 29 creatures, none above level 18. Only 6 of the 38 hostile rooms upstairs hold one of them.
- Contracts were the one thing that sent people to the rest. With them gone, the story names the Landlord twice and never sends you there.

### B4. The story stops while you grind

Quest rewards alone reach combat level 4. *Going Down* asks for 12, about six hours of fighting away, with only *Two Entries* in between.

### B5. Money has no use

- One of everything the shops sell comes to 1,230 scrip, and none of it is above level 1.
- At level 10, an hour of gathering sells for 2,000 to 3,500 scrip.
- The commendation shop was the last one that sold anything better, and it went with contracts.

### B6. Hours to earn a set, minutes to make it

A weapon and five pieces of armour take 2 to 5 minutes to gather for and craft, at every tier. The wait is all in the level, so the gear itself is never a goal.

### B7. Most people say one thing for ever

50 of 69 people have a single line. The lines are good, which is why it shows on the second visit.

### B8. The game is silent

There is no sound of any kind: no rain, no hits, no level-up.

## Overwhelming, worst first

### O1. The fabricator opens on everything

It lists all 160 patterns. A new player sees a column of red names, nearly all of them locked. A **Can make** filter exists, and it is off.

### O2. Six sizes of the same gear

- 178 pieces of equipment are six tiers of the same three outfits and eight weapons. Within a style, the weapons differ in damage by less than a fifth.
- Some slots have almost nothing to put in them: off-hand has no item in the game, eyes has 1, implant 2 and utility 2.

### O3. The opening quest teaches the whole game at once

It has 26 steps and about 800 words of instructions. Steps 8 to 16 are nine lessons in a row (equip, gather, refine, fabricate, synthesise, shop, cook, eat). The first fight is step 18.

### O4. The map shows the entire city on first open

The street level carries 56 place names and 169 markers: 53 shops, 47 stairs and lifts, 42 gathering spots and the rest. The one marker a new player needs is among them.

### O5. 33 things to eat, drink and apply

15 of them are field kits: three kinds in five strengths, from +2 to +8 for ten minutes. Of the 10 medicines, four raise the same three attack stats by different amounts.

### O6. 41 materials

Each tier has its own plating, cloth and trace. Seven of the 41 have a single use, which is to become another material.

### O7. A trading floor in the first five minutes

The opening quest sends a player with no scrip to a limit-order book for 252 items. It opens on an empty list of their own orders. Its title is still "Site Exchange", from the old world.

### O8. The same goods on every corner

42 things you can click sell something, from 13 shops. Six goods are sold by three shops each.

## What to do, in order

| | Change | Fixes | Size |
| - | - | - | - |
| 1 | Calm the first screens. The fabricator opens on what you can make now and what comes next. The map shows your objective, stations and services, with stairs and gathering behind a switch. The exchange leaves the opening quest, and opens on what is for sale | O1, O4, O7 | S |
| 2 | Make experience fall away as you outgrow a creature, so that your own level is the best place to be | B2 | S |
| 3 | Give every family of creature one move you can see coming and step out of. The boss system already does this and only two creatures use it | B1 | M |
| 4 | Bring the first fight forward to about step 10 of the opening quest, and put refining, medicine and cooking in a second one | O3, B4 | M |
| 5 | Cut the ladder. Four tiers in place of six, two weapons a style, one kit for each style, and no off-hand slot. Give the pieces that are left a real cost, such as a part from a creature of that tier | O2, O5, O6, B6 | L |
| 6 | Carry the story from level 14 to the Landlord, through the floors nothing points to now | B3, B4 | L |
| 7 | Give scrip one thing worth saving for, such as furnishing Unit 13 or colours at Perl's | B5 | M |
| 8 | Add rain, footsteps, hits and a level-up sound | B8 | M |

Do 1 to 3 first. They are the cheapest, and they change the first ten minutes and every fight after them. Item 5 changes what players own, so it needs care with saved characters.
