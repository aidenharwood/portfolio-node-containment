import { EYE_COLORS, HAIR_COLORS, SKIN_TONES } from '@containment/shared';
import { gearSet } from './armour.ts';
import { ANIMATION, KIT, SLOT } from './body.ts';
import { colourOf, shade } from './colour.ts';
import type { AppearanceDefinition, ColourSwaps } from './config.ts';

interface Palette {
  readonly skin: string;
  readonly hair: string;
  readonly eye: string;
  readonly top?: string;
  readonly legs?: string;
  readonly shoes?: string;
}

function swapsFor(palette: Palette): ColourSwaps {
  const skin = colourOf(palette.skin);
  const hair = colourOf(palette.hair);
  const top = colourOf(palette.top ?? '#4a6c7c');
  const legs = colourOf(palette.legs ?? '#3c424c');
  const shoes = colourOf(palette.shoes ?? '#4c3626');
  return [
    [SLOT.skin, skin],
    [SLOT.lips, shade(skin, -0.12)],
    [SLOT.eye, shade(colourOf(palette.eye), -0.12)],
    [SLOT.hair, hair],
    [SLOT.hairDeep, shade(hair, -0.07)],
    [SLOT.top, top],
    [SLOT.topTrim, shade(top, -0.13)],
    [SLOT.legs, legs],
    [SLOT.legsTrim, shade(legs, -0.08)],
    [SLOT.shoes, shoes],
    [SLOT.shoesTrim, shade(shoes, 0.25)],
  ];
}

const MALE = [KIT.headMale, KIT.teeMale, KIT.shortSleevesMale, KIT.handsMale, KIT.trousersMale, KIT.shoesMale];
const FEMALE = [KIT.headFemale, KIT.teeFemale, KIT.shortSleevesFemale, KIT.handsFemale, KIT.trousersFemale, KIT.shoesFemale];

export const APPEARANCE = {
  courier: 0,
  medic: 1,
  fixer: 2,
  clerk: 3,
  bulwarkPlasteel: 4,
  bulwarkSinter: 5,
  skirmisherFerro: 6,
  skirmisherVault: 7,
  adeptDuralloy: 8,
  adeptScrap: 9,
} as const;

const skin = (index: number): string => SKIN_TONES[index] ?? SKIN_TONES[0];
const hair = (index: number): string => HAIR_COLORS[index] ?? HAIR_COLORS[0];
const eye = (index: number): string => EYE_COLORS[index] ?? EYE_COLORS[0];

function armed(id: number, female: boolean, motif: Parameters<typeof gearSet>[0], form: Parameters<typeof gearSet>[1], palette: Palette, kits: readonly number[]): AppearanceDefinition {
  const set = gearSet(motif, form);
  const grip = motif === 'skirmisher' ? { idle: ANIMATION.idleRifle, walk: ANIMATION.walkRifle } : motif === 'warden' ? { idle: ANIMATION.idleStaff, walk: ANIMATION.walkStaff } : { idle: ANIMATION.idleHeavy, walk: ANIMATION.walkHeavy };
  return { id, name: set.name, female, kits, colours: swapsFor(palette), gear: set.gear, ...grip };
}

export const APPEARANCES: readonly AppearanceDefinition[] = [
  {
    id: APPEARANCE.courier,
    name: 'Courier',
    female: false,
    kits: [KIT.headMale, KIT.hairCrop, KIT.beard, KIT.teeMale, KIT.shortSleevesMale, KIT.handsMale, KIT.cargoMale, KIT.shoesMale],
    colours: swapsFor({ skin: skin(2), hair: hair(1), eye: eye(1), top: '#d8902a', legs: '#3a4250', shoes: '#2a2422' }),
    gear: [],
    idle: ANIMATION.idle,
    walk: ANIMATION.walk,
  },
  {
    id: APPEARANCE.medic,
    name: 'Medic',
    female: true,
    kits: [KIT.headFemale, KIT.hairLong, KIT.jacketFemale, KIT.longSleevesFemale, KIT.handsFemale, KIT.trousersFemale, KIT.shoesFemale],
    colours: swapsFor({ skin: skin(5), hair: hair(0), eye: eye(0), top: '#e8e4dc', legs: '#2c5a6a', shoes: '#e8e8e8' }),
    gear: [],
    idle: ANIMATION.idle,
    walk: ANIMATION.walk,
  },
  {
    id: APPEARANCE.fixer,
    name: 'Fixer',
    female: false,
    kits: [KIT.headMale, KIT.hairRidge, KIT.jacketMale, KIT.longSleevesMale, KIT.handsMale, KIT.trousersMale, KIT.shoesMale],
    colours: swapsFor({ skin: skin(0), hair: hair(10), eye: eye(7), top: '#2a2a32', legs: '#4a3a5a', shoes: '#1c1c20' }),
    gear: [],
    idle: ANIMATION.idle,
    walk: ANIMATION.walk,
  },
  {
    id: APPEARANCE.clerk,
    name: 'Clerk',
    female: true,
    kits: [KIT.headFemale, KIT.hairBun, KIT.teeFemale, KIT.shortSleevesFemale, KIT.handsFemale, KIT.trousersFemale, KIT.shoesFemale],
    colours: swapsFor({ skin: skin(3), hair: hair(6), eye: eye(2), top: '#6a8a5a', legs: '#2a2c30', shoes: '#5a3a22' }),
    gear: [],
    idle: ANIMATION.idle,
    walk: ANIMATION.walk,
  },
  armed(APPEARANCE.bulwarkPlasteel, false, 'bulwark', 'plasteel', { skin: skin(4), hair: hair(1), eye: eye(1) }, [KIT.hairBuzz, ...MALE]),
  armed(APPEARANCE.bulwarkSinter, true, 'bulwark', 'sinter', { skin: skin(1), hair: hair(5), eye: eye(3) }, [KIT.hairBun, ...FEMALE]),
  armed(APPEARANCE.skirmisherFerro, false, 'skirmisher', 'ferro', { skin: skin(6), hair: hair(0), eye: eye(0) }, [KIT.hairBuzz, KIT.beard, ...MALE]),
  armed(APPEARANCE.skirmisherVault, true, 'skirmisher', 'vaultGlass', { skin: skin(2), hair: hair(11), eye: eye(7) }, [KIT.hairLong, ...FEMALE]),
  armed(APPEARANCE.adeptDuralloy, true, 'warden', 'duralloy', { skin: skin(8), hair: hair(9), eye: eye(7) }, [KIT.hairBun, ...FEMALE]),
  armed(APPEARANCE.adeptScrap, false, 'warden', 'scrap', { skin: skin(7), hair: hair(0), eye: eye(5) }, [KIT.hairCrop, KIT.beard, ...MALE]),
];
