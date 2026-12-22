import { library } from '../cache/library.ts';

export interface Exhibit {
  readonly kind: 'prop' | 'creature' | 'person' | 'model' | 'texture';
  readonly name: string;
}

export interface Shelf {
  readonly name: string;
  readonly exhibits: () => readonly Exhibit[];
}

const modelsUnder = (folder: string) => (): Exhibit[] =>
  library().archive.groups('models').filter(({ name }) => name.startsWith(`${folder}/`)).map(({ name }) => ({ kind: 'model', name }));

export const SHELVES: readonly Shelf[] = [
  { name: 'Objects', exhibits: () => library().propNames.map((name) => ({ kind: 'prop', name })) },
  { name: 'Creatures', exhibits: () => library().creatureNames.map((name) => ({ kind: 'creature', name })) },
  { name: 'People', exhibits: () => ['recruit', 'courier', 'clinic', 'security', 'salvage', 'street', 'command', 'workshop'].map((name) => ({ kind: 'person', name })) },
  { name: 'Worn', exhibits: modelsUnder('worn') },
  { name: 'Items', exhibits: modelsUnder('item') },
  { name: 'Building pieces', exhibits: modelsUnder('piece') },
  { name: 'Textures', exhibits: () => library().archive.groups('textures').map(({ name }) => ({ kind: 'texture', name })) },
];
