# Gear variety audit, 2026-12-28

Scope: everything a melee or ranged operative can wear or wield. Psionic gear was being reworked on another branch and is only counted here, not changed.

Damage figures come from `playerAttackProfile` at the level each tier unlocks. Nobody has played through the new gear yet.

## What was wrong

1. **Three weapons a style, six times over.** Melee had the Shock Baton, Monoblade and Power Hammer, and ranged had the Coil Pistol, Pulse Carbine and Rail Rifle. Bailiff's Stamp was the only one of the 37 that was not a tier weapon.
2. **Three weapon kinds nobody could own.** The knife, polearm and scattergun had rules and attack motions, but no items and no models.
3. **Two weapons with no reason to pick them.** The Shock Baton matched the Monoblade in speed, reach and grip and hit softer. The Coil Pistol lost to the Pulse Carbine, and the hand it left free had nothing to hold.
4. **One armour set a style.** Every tier split its stats the same way, so there was never a choice between hitting harder and lasting longer.
5. **Empty slots.** Secondary had no items. Eyes had two. Implants had two, both for beginners.

## What changed

| | Before | After |
| - | - | - |
| Melee weapon kinds | 3 | 6 |
| Ranged weapon kinds | 3 | 5 |
| Armour sets for each of the two styles | 1 | 2 |
| Secondary items | 0 | 13 |
| Eyes and implants to craft | 3 | 14 |
| Unique melee and ranged weapons | 1 | 6 |

- **Vibroknife** (3 ticks) and **Needler** (3 ticks, one-handed) hit lightly and often. **Shock Lance** reaches two tiles. **Arc Cleaver** (7 ticks) has the biggest single hit in the game. **Scattergun** beats the carbine by about 15% inside three tiles.
- **Breacher** and **Sharpshooter** armour keeps about 60% of the defence and adds Power or Accuracy to every piece. A full Vault Glass set trades 58 Armor for 16 Power.
- **Buckler** and **Spotter Drone** go in the secondary slot, so only one-handed weapons can use them. A pistol with a drone comes level with a carbine, at shorter range.
- **The Shock Baton** now gives a little Armor.
- **Uniques:** Cable Tooth, Final Demand, Card Declined, Repossession Order, Load-Bearing and Door Policy, from creatures between levels 4 and 42.

`specialistGear.test.ts` holds the trades in place: a specialist set must give up defence for offence, no weapon may fall below 60% of the best of its style, and no weapon may be a worse copy of another.

## What is still thin

1. **Utility has nothing to craft.** Every piece is a unique or a quest reward.
2. **Nothing new after level 50.** The last tier still unlocks in the first hour or so (S1 in the skills audit).
3. **Shops stop at Ferro.** Above that, new gear comes from the fabricator, other players or a drop.
