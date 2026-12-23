import type { Physique } from '@containment/shared';
import { ANIMATION, SKELETON, type Skeleton } from '../lowpoly/animation.ts';
import { decodeModel } from '../lowpoly/codec.ts';
import type { ModelData } from '../lowpoly/model.ts';
import { clipOf, type Clip } from '../lowpoly/pose.ts';
import { Archive, type IndexName } from './archive.ts';
import { CONFIG, TEXTURE_IMAGE, type Creature, type Place, type PropLook, type TextureImage, type Wearable } from './records.ts';
import { decode, type Codec, type ValueOf } from './schema.ts';

function kept<K, V>(known: Map<K, V>, key: K, make: () => V): V {
  let value = known.get(key);
  if (value === undefined) known.set(key, (value = make()));
  return value;
}

export class Library {
  readonly archive: Archive;
  readonly wearables: readonly Wearable[];
  readonly textures: readonly TextureImage[];
  readonly font: ValueOf<typeof CONFIG.font>;
  private readonly models = new Map<number, ModelData>();
  private readonly skeletons = new Map<string, Skeleton>();
  private readonly clips = new Map<string, Clip>();
  private readonly props: ReadonlyMap<string, readonly PropLook[]>;
  private readonly worn: ReadonlyMap<string, Wearable>;
  private readonly creatures: ReadonlyMap<string, Creature>;
  private readonly hands: ValueOf<typeof CONFIG.hands>;

  constructor(archive: Archive) {
    this.archive = archive;
    this.props = new Map(this.config('props').map(({ name, looks, variants }) => [name, variants.map((look) => looks[look]!)]));
    this.wearables = this.config('wearables');
    this.worn = new Map(this.wearables.map((wearable) => [wearable.key, wearable]));
    this.creatures = new Map(this.config('creatures').map((creature) => [creature.name, creature]));
    this.hands = this.config('hands');
    this.font = this.config('font');
    this.textures = archive.groups('textures').map(({ id }) => decode(TEXTURE_IMAGE, archive.read('textures', id)));
  }

  model(id: number): ModelData {
    return kept(this.models, id, () => decodeModel(this.archive.read('models', id)));
  }

  named(name: string): ModelData | null {
    const entry = this.archive.find('models', name);
    return entry ? this.model(entry.id) : null;
  }

  piece(name: string): ModelData {
    const piece = this.named(`piece/${name}`);
    if (!piece) throw new Error(`the content cache has no piece called "${name}"`);
    return piece;
  }

  prop(name: string, variant: number): PropLook {
    const variants = this.props.get(name);
    const look = variants?.[variant % variants.length];
    if (!look) throw new Error(`the content cache has no prop "${name}"`);
    return look;
  }

  get propNames(): readonly string[] {
    return [...this.props.keys()];
  }

  get creatureNames(): readonly string[] {
    return [...this.creatures.keys()];
  }

  creature(name: string): Creature {
    const creature = this.creatures.get(name);
    if (!creature) throw new Error(`the content cache has no creature called "${name}"`);
    return creature;
  }

  wearable(key: string): Wearable {
    const wearable = this.worn.get(key);
    if (!wearable) throw new Error(`the content cache has nothing to wear called "${key}"`);
    return wearable;
  }

  ownPiece(itemId: string): Wearable | undefined {
    return this.worn.get(itemId);
  }

  grip(physique: Physique): Place {
    return this.hands.grip[physique];
  }

  tip(weapon: string | null, physique: Physique): Place {
    const held = this.hands.tips.find((tip) => tip.weapon === weapon) ?? this.hands.tips.find((tip) => tip.weapon === null)!;
    return held.at[physique];
  }

  skeleton(name: string): Skeleton {
    return kept(this.skeletons, name, () => decode(SKELETON, this.group('skeletons', name)));
  }

  clip(skeleton: string, name: string): Clip {
    return kept(this.clips, `${skeleton}/${name}`, () => clipOf(decode(ANIMATION, this.group('animations', `${skeleton}/${name}`)), this.skeleton(skeleton)));
  }

  private group(index: IndexName, name: string): Uint8Array {
    const entry = this.archive.find(index, name);
    if (!entry) throw new Error(`the ${index} index has nothing called "${name}"`);
    return this.archive.read(index, entry.id);
  }

  private config<K extends keyof typeof CONFIG>(name: K): ValueOf<(typeof CONFIG)[K]> {
    return decode(CONFIG[name] as Codec<ValueOf<(typeof CONFIG)[K]>>, this.group('config', name));
  }
}

let opened: Library | null = null;
const waiting: (() => void)[] = [];

export const openCache = (bytes: Uint8Array): void => {
  opened = new Library(new Archive(bytes));
  for (const run of waiting.splice(0)) run();
};

export const onceCacheOpen = (run: () => void): void => {
  if (opened) run();
  else waiting.push(run);
};

export const cacheOpen = (): boolean => opened !== null;

export function library(): Library {
  if (!opened) throw new Error('The content cache has not been loaded yet.');
  return opened;
}
