# Gear balance audit, 2026-12-28

Scope: every craftable weapon, armour set, off-hand, visor and implant for all three styles, and every unique weapon, after the Psionics spellbook and the new melee and ranged gear were merged. The tables describe the game before any change. The suggestions were applied the same day: see [What was applied](#what-was-applied).

## How it was measured

Seeded fights, blow by blow, against every ordinary creature between levels 10 and 46, weighted by how many of each stand in the world. The operative is the creature's level, wears the best tier for it, starts at the edge of their reach and stands still. Creatures close in a tile a tick, as they do on the server. The time to heal afterwards and to gather any trace burnt counts against a loadout.

Each cell is experience a minute as a share of the best loadout in that band, then the share of integrity lost in a fight.

**Not covered:** stepping back between shots, notices, food, parties, and the bosses' special attacks. Moving would help long guns most, so ranged is somewhat better in good hands than it looks here. No creature is above level 50, so nothing here speaks for 50 to 100.

## Where the styles stand

Best loadout of each style:

| Levels | Melee | Ranged | Psionic |
| - | - | - | - |
| 10–17 | **100%** / 23% | 85% / 26% | 71% / 27% |
| 20–29 | **100%** / 29% | 78% / 36% | 99% / 23% |
| 32–38 | 80% / 46% | 70% / 52% | **100%** / 29% |
| 42–46 | 80% / 55% | 65% / 65% | **100%** / 33% |

## What is wrong, worst first

### S1. Breacher and Sharpshooter armour make the standard sets pointless

The specialist sets were meant to trade safety for damage. With every weapon in every band they earn at least as much and never lose more integrity. A maul at 42–46 loses 55% in Breacher and 57% in standard plate.

Fights end sooner, and the defence given up rarely matters. Nothing above level 15 makes ranged attacks, and from level 20 there are 26 psionic spots to 14 melee ones. Neither the bulwark nor the skirmisher line has any Cognitive Ward, so there is nothing to give up.

It is worst at Scrap, where a specialist set does 24–35% more damage for the same price in the shop.

### S2. Ranged is the weakest style from level 20

It trails the best style by 22% in the twenties and 35% in the forties, and loses the most integrity. Its main defence, Deflection, stops nothing past level 15. The new gear helped (it was at 40% in the forties) but did not close the gap.

### S3. Psionics is far ahead late and behind early

From level 40, Garnishment in a Resonator earns the most and is also the safest thing in the game. At 10–17 Psionics is 29% behind melee. It was 11% behind before melee got implants, respirators and Breacher armour, and it has no equivalent of its own.

### S4. Four weapons have no job

| Weapon | Behind the best of its style | Why |
| - | - | - |
| Coil Pistol | 10–22% | The new Needler beats it in every band |
| Shock Lance | 14–24% | One tile of extra reach buys one blow |
| Shock Baton | 5–17% | The Armor it was just given is not enough |
| Antenna | 13–20% | Seven tiles of reach buys one or two free shots |

Reach is worth little everywhere, because a creature crosses even nine tiles in under three seconds. For the same reason the Scattergun beats the Pulse Carbine and Rail Rifle in every band.

### S5. Most melee and ranged uniques are not worth finding

`charges.test.ts` asks a psionic unique to beat a plain weapon of its level by 15%. Averaged over its first three levels, the others manage:

| Unique | Now | Stat now | For 15% |
| - | - | - | - |
| Final Demand | 1.38× | 11 | fine |
| Load-Bearing | 1.24× | 45 | fine, but level 30 crafts its equal |
| Cable Tooth | 1.13× | 9 | 10 |
| Repossession Order | 1.13× | 29 | 30 |
| Bailiff's Stamp | 1.11× | 57 | 61 |
| Door Policy | 1.05× | 62 | 71 |

They drop from ordinary creatures at about 1%. The psionic ones drop from bosses at 3–4%.

### S6. Levelling is now quicker than intended

By averages and not blow by blow, 1 to 100 in the best of everything takes about 9.4 hours in melee (it was 10.5) and 9.8 in ranged (11.6). The target is 10 to 12. `pacing.test.ts` does not notice, because its model only wears the old gear.

## What is fine

- Vibroknife, Monoblade, Power Hammer and Arc Cleaver are within about 10% of each other in every band, with different speeds and hands.
- The Vibroknife and Monoblade with a Buckler keep up with the two-handed weapons.
- Citation is level with melee in the twenties, as designed, and Late Fees and Citation trade places.
- Nothing sells back for more than it costs. The best profit from bought parts is 6 scrip, on a Scav Jacket. No piece takes more than a minute to gather for.

## Suggested changes

The first two were tried together in the same simulation.

1. **Give the standard bulwark and skirmisher sets a little Cognitive Ward,** 12% of their main defence, and leave the specialist sets without. Both sets then earn within about 6% of each other, and the standard one is usually the safer, by up to 4 points.
2. **Weapons:**

| Weapon | Now | Suggested |
| - | - | - |
| Coil Pistol | 5 ticks, ×1 | 4 ticks, ×0.88 |
| Pulse Carbine | ×1 | ×1.1 |
| Rail Rifle | ×1.35 | ×1.45 |
| Needler | ×0.6 | ×0.62 |
| Shock Lance | ×0.9 | ×1 |
| Shock Baton | Power | 12% more Power |

   Every weapon of a style then lands within about 12% of the best one in the same armour. 0.35 of Ward was too much, and so was a 4-tick pistol at full strength.
3. **Raise the four uniques** to the numbers in S5, and hold them to 15% with a test like the psionic one.
4. **Take the offence off some Scrap specialist pieces.** Leaving it on the hands and torso only brings the lead down from 24–35% to 1–2%, so the right answer is in between.
5. **Teach the pacing model the new gear** before retuning anything for S6.

Three things need a decision, not a number:

- **Ranged (S2)** stays 11–19% behind melee even with these changes. It could get creatures that shoot past level 15, so Deflection matters again, or simply more damage.
- **Psionics late (S3):** Garnishment could heal less, or stay the reward for burning trace.
- **Psionics early (S3):** a Focus implant and visor at 10 would mostly close it.

## What was applied

All five suggestions, with these details:

- **Ward lining:** 12% of the main defence on every standard bulwark and skirmisher piece but the hands, because no piece may show more than three stats.
- **Weapons:** as in the table. The Shock Baton's Power went from `4 + 0.7·level` to `4 + 0.8·level`.
- **Uniques:** Cable Tooth 10, Repossession Order 30, Bailiff's Stamp 61, Door Policy 71.
- **Scrap:** specialist pieces carry their bonus on the head, torso and hands only, for 13–15% more damage over levels 1 to 9. That is the same trade as the later tiers.
- **Pacing:** the model now tries every craftable outfit. It put melee at 9.5 hours and ranged at 9.8, below the target of 10, so a kill pays `45 + 6.8·level` where it paid `45 + 7.5·level`.

| 1 to 100 | Before | After |
| - | - | - |
| Melee | 9.5h | 10.3h |
| Ranged | 9.8h | 10.6h |
| Psionic | 10.4h | 11.2h |

The simulation on the real numbers, as standard set / specialist set:

| Levels | Best melee | Best ranged | Best psionic |
| - | - | - | - |
| 10–17 | 95% / 100% | 83% / 85% | 71% |
| 20–29 | 100% / 100% | 83% / 82% | 99% |
| 32–38 | 80% / 79% | 72% / 70% | 100% |
| 42–46 | 80% / 81% | 63% / 66% | 100% |

## Creatures that shoot

Ranged (S2) and late Psionics (S3) had one cause: from level 16 nothing made ranged attacks. Deflection stopped nothing, and nothing punished Psionics for having none. Five creatures now do:

| Level | Creature | Spots | Where |
| - | - | - | - |
| 24 | Repo Handler | 2 | Customs House holding, Canal Court level 4 |
| 27 | Riveter | 2 | Pump Tower steam loft |
| 34 | Process Server | 2 | Slip House evictions |
| 39 | Call Screener | 2 | MCorp Relay records |
| 44 | Loss Adjuster | 3 | Pump Tower roof |

One Repo Hound and one Steam Wraith made way for them, because those floors were full. Best loadout of each style afterwards:

| Levels | Melee | Ranged | Psionic |
| - | - | - | - |
| 20–29 | 100% | 89% | 94% |
| 32–39 | 96% | 98% | 100% |
| 42–46 | 100% | 90% | 99% |

Every style is now the best one against the creatures that attack the way it does. The hardest match is Psionics against a Loss Adjuster, won 79% of the time.

Psionics between levels 10 and 17 is still 29% behind melee. That is the one decision left.
