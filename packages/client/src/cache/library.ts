import { decodeModel } from '../lowpoly/codec.ts';
import type { ModelData } from '../lowpoly/model.ts';
import { Archive } from './archive.ts';
import { PROPS, type PropLook } from './records.ts';
import { decode, type Codec } from './schema.ts';

export class Library {
  readonly archive: Archive;
  private readonly models = new Map<number, ModelData>();
  private readonly props: ReadonlyMap<string, readonly PropLook[]>;

  constructor(archive: Archive) {
    this.archive = archive;
    this.props = new Map(this.config('props', PROPS).map(({ name, looks, variants }) => [name, variants.map((look) => looks[look]!)]));
  }

  model(id: number): ModelData {
    let model = this.models.get(id);
    if (!model) this.models.set(id, (model = decodeModel(this.archive.read('models', id))));
    return model;
  }

  prop(name: string, variant: number): PropLook {
    const variants = this.props.get(name);
    const look = variants?.[variant % variants.length];
    if (!look) throw new Error(`the content cache has no prop "${name}"`);
    return look;
  }

  private config<T>(name: string, codec: Codec<T>): T {
    const entry = this.archive.find('config', name);
    if (!entry) throw new Error(`the content cache has no ${name}`);
    return decode(codec, this.archive.read('config', entry.id));
  }
}

let opened: Library | null = null;

export const openCache = (bytes: Uint8Array): void => {
  opened = new Library(new Archive(bytes));
};

export const cacheOpen = (): boolean => opened !== null;

export function library(): Library {
  if (!opened) throw new Error('The content cache has not been loaded yet.');
  return opened;
}
