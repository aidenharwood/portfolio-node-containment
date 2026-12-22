import { PLAYER_SCALE } from '@containment/shared';
import type { ModelBuilder } from '../kit/builder.ts';
import type { Pair } from '../kit/scenery.ts';

export interface Measures {
  readonly doorways: Pair[];
  readonly storeys: number[];
}

const taken = new WeakMap<ModelBuilder, Measures>();

export function measuresOf(b: ModelBuilder): Measures {
  let measures = taken.get(b);
  if (!measures) taken.set(b, (measures = { doorways: [], storeys: [] }));
  return measures;
}

export function doorway(b: ModelBuilder, wide: number, tall: number): Pair {
  if (wide < PLAYER_SCALE.doorWidth || tall < PLAYER_SCALE.doorway) throw new Error(`A doorway ${wide} by ${tall} is too small for a person`);
  measuresOf(b).doorways.push([wide, tall]);
  return [wide, tall];
}

export function storeys(b: ModelBuilder, from: number, rise: number, count: number): number[] {
  if (rise < PLAYER_SCALE.storey) throw new Error(`A storey ${rise} high is too low for a person`);
  for (let level = 0; level < count; level++) measuresOf(b).storeys.push(rise);
  return Array.from({ length: count }, (_, level) => from + level * rise);
}
