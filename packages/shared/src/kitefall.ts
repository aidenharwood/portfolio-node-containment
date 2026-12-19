// Positions in the continuous, side-on flight path, in landscape pixels.
export const perches = {
  inn: [95, 'Nest Inn'],
  sora: [230, 'Sora'],
  loom: [370, 'Windloom'],
  flax: [655, 'Sunflax'],
  ore: [810, 'Glass vein'],
  moth: [965, 'Ash moth'],
  winch: [1085, 'Winch'],
  market: [1360, 'Pip'],
  guardian: [1520, 'Hush'],
  horn: [1680, 'Dawn horn'],
} as const;
export type Perch = keyof typeof perches;
export const flightActions = ['wear', 'eat', 'guard', 'walk', ...(Object.keys(perches) as Perch[])] as const;
export type FlightAction = (typeof flightActions)[number];

export const lessons: [FlightAction, string, string][] = [
  [
    'sora',
    'Find the kite keeper',
    'Tap the ground to walk or tap Sora to approach and talk. The gold arrow points to your next task.',
  ],
  [
    'flax',
    'Gather sunflax',
    'Follow the rope bridge east. Tap the golden grass twice for two fibres. Plants and veins replenish after each harvest.',
  ],
  [
    'ore',
    'Mine singing glass',
    'Tap the blue crystal. Check Pack to see your materials. Gathering, crafting and victories earn XP. Each level adds two hearts.',
  ],
  [
    'loom',
    'Weave a glasswing',
    'Return west to the loom. Tap it to spend two fibres and one glass on a wing with a cutting edge.',
  ],
  ['wear', 'Fit your wing', 'Open Pack and equip the glasswing. Its edge doubles your strike from two to four.'],
  [
    'moth',
    'Hunt an ash moth',
    'Tap the moth to strike. It counters after each surviving hit. At zero hearts you return to the inn and keep your gear.',
  ],
  [
    'winch',
    'Unfurl the crossing',
    'Use the moth’s silk at the winch to span the gap. Cross by tapping a landmark on the far side.',
  ],
  ['market', 'Trade with Pip', 'Spend two of your four shells on a pear. You can earn more by hunting moths.'],
  [
    'eat',
    'Recover your hearts',
    'Eat a pear from your Pack for six hearts. The inn also heals you for free between fights.',
  ],
  [
    'guardian',
    'Challenge Hush',
    'Strike the storm sentinel. Watch its next move. A flash means a heavy blow is coming.',
  ],
  [
    'guard',
    'Turn the lightning',
    'Use Guard during a flash to reflect four damage and avoid the blow. You can retreat by walking away, but enemies recover too.',
  ],
  [
    'guardian',
    'Break the storm',
    'Strike between flashes and guard each flash. Eating takes no turn. Defeat Hush to free the horn.',
  ],
  [
    'horn',
    'Call the morning',
    'Sound the horn. Your journey saves automatically to this account. Worlds returns you to the world picker.',
  ],
];
export function newFlier(name: string, colour: number) {
  return {
    name,
    colour,
    x: 160,
    step: 0,
    hp: 12,
    xp: 0,
    fibre: 0,
    glass: 0,
    wing: 0,
    silk: 0,
    shells: 0,
    pears: 0,
    enemy: 0,
    flash: false,
    note: 'The sky has gone quiet. Even the windmills have stopped.',
  };
}
export type Flier = ReturnType<typeof newFlier>;
export const rank = (p: Flier) => 1 + Math.floor(p.xp / 10);
export const hearts = (p: Flier) => 10 + rank(p) * 2;
export const coast = (p: Flier) => (p.step >= 7 ? 1760 : 1120);

export function fly(p: Flier, action: FlightAction, destination = p.x): string {
  const goal = lessons[p.step]?.[0];
  function advance() {
    if (goal === action) p.step++;
  }
  function rest() {
    p.hp = hearts(p);
  }
  if (action === 'wear') {
    if (!p.wing) return 'Weave a wing first.';
    p.wing = 2;
    advance();
    return 'Glasswing fitted. Your strike deals four damage.';
  }
  if (action === 'eat') {
    if (!p.pears) return 'Pip sells pears for two shells.';
    if (p.hp === hearts(p) && goal !== 'eat') return 'Already at full health.';
    p.pears--;
    p.hp = Math.min(hearts(p), p.hp + 6);
    advance();
    return 'A mouthful of sunlight. Recovered up to six hearts.';
  }
  if (action === 'guard') {
    if (!p.flash) return 'Wait for the flash before guarding.';
    p.flash = false;
    p.enemy -= 4;
    advance();
    return 'Reflected the bolt! Strike now.';
  }
  const x = action === 'walk' ? Math.max(40, Math.min(coast(p), destination)) : perches[action][0];
  if (x > coast(p)) return 'The second bridge is down. Repair it at the winch.';
  if (x !== p.x) {
    p.enemy = 0;
    p.flash = false;
  }
  p.x = x;
  switch (action) {
    case 'walk':
      return 'Tap a landmark to interact.';
    case 'sora':
      advance();
      return '“Our islands ride a giant ray. She’s sinking in her sleep. Wake her with the horn beyond the storm!”';
    case 'inn':
      rest();
      return 'You slept beside the warm kiln. Hearts restored.';
    case 'flax':
    case 'ore':
      if (!p.step) return 'Speak to Sora first.';
      p.xp++;
      if (action === 'ore') p.glass++;
      else p.fibre++;
      if (action === 'ore' || p.fibre >= 2) advance();
      return (action === 'ore' ? 'Singing glass' : 'Sunflax') + ' +1  ·  +1 XP';
    case 'loom':
      if (p.wing) return 'Your wing is ready. Check your Pack.';
      if (goal !== action || p.fibre < 2 || !p.glass)
        return 'Follow Sora’s lessons to gather two fibres and one glass.';
      p.fibre -= 2;
      p.glass--;
      p.wing = 1;
      p.xp += 3;
      advance();
      return 'Glasswing woven  ·  +3 XP';
    case 'winch':
      if (p.step >= 7) return 'The silk holds steady.';
      if (!p.silk) return 'Hunt a moth for silk first.';
      p.silk--;
      advance();
      return 'The silk bridge unfurls across the chasm.';
    case 'market':
      if (p.shells < 2) return '“Bring me two shells for a pear.”';
      p.shells -= 2;
      p.pears++;
      advance();
      return '“One sunpear for the road!”  ·  −2 shells';
    case 'guardian':
    case 'moth': {
      const boss = action === 'guardian';
      if (boss && p.step >= 12) return 'Only a feather remains.';
      if (boss && p.step < 9) return 'Recover with Pip’s pear before fighting Hush.';
      if (p.wing !== 2) return 'Fit your glasswing before hunting.';
      if (p.flash) {
        p.hp -= 8;
        if (p.hp <= 0) p.flash = false;
      } else {
        p.enemy = (p.enemy || (boss ? 20 : 12)) - 4;
        if (p.enemy <= 0) {
          p.shells += boss ? 10 : 4;
          p.xp += boss ? 10 : 4;
          if (!boss) p.silk++;
          advance();
          return boss ? 'The storm breaks! +10 shells  ·  +10 XP' : 'Silk +1  ·  +4 shells  ·  +4 XP';
        }
        if (boss) {
          p.flash = true;
          if (p.step === 9) advance();
          return 'Hush flashes white. Guard!';
        }
        p.hp -= 3;
      }
      if (p.hp > 0) return boss ? 'Lightning! Lost eight hearts.' : 'The moth bites back. Lost three hearts.';
      p.x = perches.inn[0];
      p.enemy = 0;
      rest();
      return 'Sora carried you home. Your belongings are safe.';
    }
    case 'horn':
      if (p.step < 12) return 'The storm swallows every note.';
      advance();
      return 'The great ray wakes. Below her wings, a thousand smaller rays rise to meet the sun.';
  }
}
