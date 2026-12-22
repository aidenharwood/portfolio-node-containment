import { EYE_COLORS, HAIR_COLORS, SKIN_TONES } from '@containment/shared';
import { gearSet, issuedWeapon } from './armour.ts';
import { KIT } from './body.ts';
import type { AppearanceDefinition } from './config.ts';
import { ANIMATION } from './stance.ts';
import { garmentsOf } from './streetwear.ts';
import { swapsFor, type Palette } from './wardrobe.ts';

const MALE = [KIT.headMale, KIT.teeMale, KIT.shortSleevesMale, KIT.handsMale, KIT.trousersMale, KIT.shoesMale];
const FEMALE = [KIT.headFemale, KIT.teeFemale, KIT.shortSleevesFemale, KIT.handsFemale, KIT.trousersFemale, KIT.shoesFemale];

export const APPEARANCE = {
  courier: 0,
  medic: 1,
  fixer: 2,
  guard: 3,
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
    colours: swapsFor({ skin: skin(2), hair: hair(1), eye: eye(1), top: '#3a4149', legs: '#23272e', shoes: '#3a3f46' }),
    gear: garmentsOf('courier'),
    idle: ANIMATION.idle,
    walk: ANIMATION.walk,
  },
  {
    id: APPEARANCE.medic,
    name: 'Street medic',
    female: true,
    kits: [KIT.headFemale, KIT.hairLong, KIT.jacketFemale, KIT.longSleevesFemale, KIT.handsFemale, KIT.trousersFemale, KIT.shoesFemale],
    colours: swapsFor({ skin: skin(5), hair: hair(0), eye: eye(0), top: '#a3abb0', legs: '#1f3a42', shoes: '#565c62' }),
    gear: garmentsOf('medic'),
    idle: ANIMATION.idle,
    walk: ANIMATION.walk,
  },
  {
    id: APPEARANCE.fixer,
    name: 'Fixer',
    female: false,
    kits: [KIT.headMale, KIT.hairRidge, KIT.jacketMale, KIT.longSleevesMale, KIT.handsMale, KIT.cargoMale, KIT.shoesMale],
    colours: swapsFor({ skin: skin(0), hair: hair(10), eye: eye(7), top: '#3b2f4e', legs: '#1d1f26', shoes: '#2a2a30' }),
    gear: [...garmentsOf('fixer'), issuedWeapon('blade')],
    idle: ANIMATION.idle,
    walk: ANIMATION.walk,
  },
  {
    id: APPEARANCE.guard,
    name: 'Transit guard',
    female: true,
    kits: [KIT.headFemale, KIT.hairBun, KIT.teeFemale, KIT.shortSleevesFemale, KIT.handsFemale, KIT.trousersFemale, KIT.shoesFemale],
    colours: swapsFor({ skin: skin(3), hair: hair(6), eye: eye(2), top: '#2c3a4a', legs: '#1f262f', shoes: '#30363d' }),
    gear: [...garmentsOf('guard'), issuedWeapon('baton')],
    idle: ANIMATION.idle,
    walk: ANIMATION.walk,
  },
  armed(APPEARANCE.bulwarkPlasteel, false, 'bulwark', 'plasteel', { skin: skin(4), hair: hair(1), eye: eye(1) }, [KIT.hairBuzz, ...MALE]),
  armed(APPEARANCE.bulwarkSinter, true, 'bulwark', 'sinter', { skin: skin(1), hair: hair(5), eye: eye(3) }, [KIT.hairBun, ...FEMALE]),
  armed(APPEARANCE.skirmisherFerro, false, 'skirmisher', 'ferro', { skin: skin(6), hair: hair(0), eye: eye(0) }, [KIT.hairBuzz, KIT.beard, ...MALE]),
  armed(APPEARANCE.skirmisherVault, true, 'skirmisher', 'vaultGlass', { skin: skin(2), hair: hair(11), eye: eye(7) }, [KIT.hairLong, ...FEMALE]),
  armed(APPEARANCE.adeptDuralloy, true, 'warden', 'duralloy', { skin: skin(3), hair: hair(9), eye: eye(4) }, [KIT.hairBun, ...FEMALE]),
  armed(APPEARANCE.adeptScrap, false, 'warden', 'scrap', { skin: skin(7), hair: hair(0), eye: eye(5) }, [KIT.hairCrop, KIT.beard, ...MALE]),
];
