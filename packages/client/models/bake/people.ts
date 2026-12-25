import { PHYSIQUES, type Physique } from '@containment/shared';
import type { ArchiveWriter } from '../../src/cache/archive.ts';
import { CONFIG, type Place, type Wearable } from '../../src/cache/records.ts';
import { encode } from '../../src/cache/schema.ts';
import { ANIMATION, SKELETON, type Animation } from '../../src/lowpoly/animation.ts';
import { GEAR_PIECES } from '../body/armour.ts';
import { ARSENAL, tipOf, type ArsenalKind } from '../body/arsenal.ts';
import { BODY_PARTS, HAIR, sculpt } from '../body/body.ts';
import type { ModelBuilder } from '../kit/builder.ts';
import { AUGMENT_BUILDS, FACE_MARK_BUILDS } from '../body/features.ts';
import { HUMANOID } from '../body/figure.ts';
import { FRAMES, type Frame } from '../body/frame.ts';
import { FAMILIES, GRIPS } from '../../src/lowpoly/handling.ts';
import { broom, KEEPSAKES, serviceTool } from '../body/keepsakes.ts';
import { ATTACK_KEYS, attackAnimation, deathAnimation, readyCycle, workAnimation, workCycle } from '../body/motions.ts';
import { PASTIMES } from '../body/pastimes.ts';
import { gripOf } from '../body/plating.ts';
import { idleCycle, runCycle, walkCycle } from '../body/stance.ts';
import { GARMENTS } from '../body/streetwear.ts';
import type { Covered } from '../../src/lowpoly/wearing.ts';
import type { ModelShelf } from './shelf.ts';

type Build = (b: ModelBuilder, body: Frame) => void;

export interface Piece {
  readonly key: string;
  readonly build: Build;
  readonly hides?: readonly Covered[];
  readonly motif?: string;
  readonly slot?: string;
  readonly weapon?: string;
}

const named = (prefix: string, builds: Readonly<Record<string, Build>>): Piece[] => Object.entries(builds).map(([name, build]) => ({ key: `${prefix}${name}`, build }));

export const PIECES: readonly Piece[] = [
  ...named('bare ', BODY_PARTS),
  ...named('hair ', HAIR),
  ...named('', FACE_MARK_BUILDS),
  ...named('', AUGMENT_BUILDS),
  ...GEAR_PIECES,
  ...[...Object.entries(GARMENTS), ...Object.entries(KEEPSAKES)].map(([key, { hides, build }]): Piece => ({ key, hides, build })),
  { key: 'service tool', build: serviceTool },
  { key: 'broom', build: broom },
];

export const builtPiece = ({ build }: Piece, physique: Physique) => sculpt((b) => build(b, FRAMES[physique]));

export const HUMAN_CLIPS: Readonly<Record<string, () => Animation>> = {
  ...Object.fromEntries(GRIPS.flatMap((grip) => [[`idle ${grip}`, () => idleCycle(grip)], [`walk ${grip}`, () => walkCycle(grip)], [`run ${grip}`, () => runCycle(grip)]])),
  ...Object.fromEntries(FAMILIES.map((family) => [`ready ${family}`, () => readyCycle(family)])),
  ...Object.fromEntries((Object.keys(ATTACK_KEYS) as (keyof typeof ATTACK_KEYS)[]).map((motion) => [`attack ${motion}`, () => attackAnimation(motion)])),
  'work': () => workAnimation(false),
  'work heavy': () => workAnimation(true),
  'stoop': workCycle,
  'death': deathAnimation,
  ...Object.fromEntries(Object.entries(PASTIMES).map(([activity, build]) => [`doing ${activity}`, build])),
};

const perPhysique = <T>(make: (physique: Physique) => T): Record<Physique, T> => Object.fromEntries(PHYSIQUES.map((physique) => [physique, make(physique)])) as Record<Physique, T>;

export function bakePeople(archive: ArchiveWriter, shelf: ModelShelf): void {
  const wearables = PIECES.map((piece): Wearable => ({
    key: piece.key,
    hides: piece.hides ?? [],
    motif: piece.motif ?? null,
    slot: piece.slot ?? null,
    weapon: piece.weapon ?? null,
    models: perPhysique((physique) => shelf.put(`worn/${piece.key}/${physique}`, builtPiece(piece, physique))),
  }));
  archive.add('config', 'wearables', encode(CONFIG.wearables, wearables));
  const tips = [null, ...(Object.keys(ARSENAL) as ArsenalKind[])].map((weapon) => ({ weapon, at: perPhysique((physique): Place => tipOf(weapon, FRAMES[physique])) }));
  archive.add('config', 'hands', encode(CONFIG.hands, { grip: perPhysique((physique): Place => gripOf(FRAMES[physique])), tips }));
  archive.add('skeletons', 'humanoid', encode(SKELETON, HUMANOID));
  for (const [name, build] of Object.entries(HUMAN_CLIPS)) archive.add('animations', `humanoid/${name}`, encode(ANIMATION, build()));
}
