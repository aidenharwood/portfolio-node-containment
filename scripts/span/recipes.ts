import type { BuildingSpec } from './places.ts';

type Facing = 'north' | 'east' | 'south' | 'west';

export interface Recipe {
  readonly objects: { object: string; dx: number; dy: number; facing?: Facing }[];
  readonly npcs: { npc: string; dx: number; dy: number }[];
  readonly creatures: { creature: string; dx: number; dy: number }[];
  readonly elites: { creature: string; dx: number; dy: number }[];
  readonly late: { object: string; dx: number; dy: number; facing?: Facing; after: number }[];
  readonly anchors: Record<string, { dx: number; dy: number }>;
}

const S: Facing = 'south';

export function recipeOf(building: BuildingSpec): Recipe {
  const out: Recipe = { objects: [], npcs: [], creatures: [], elites: [], late: [], anchors: {} };
  const put = (object: string, dx: number, dy: number, facing?: Facing): void => void out.objects.push({ object, dx, dy, ...(facing ? { facing } : {}) });
  const npcs = building.npcs ?? [];
  const person = (index: number, dx: number, dy: number): void => {
    const npc = npcs[index];
    if (npc) out.npcs.push({ npc, dx, dy });
  };
  const beasts = (spots: readonly (readonly [number, number])[]): void => {
    (building.creatures ?? []).forEach((creature, index) => {
      const spot = spots[index % spots.length]!;
      out.creatures.push({ creature, dx: spot[0], dy: spot[1] });
    });
  };
  const { w, h } = building;
  switch (building.recipe) {
    case 'outpost':
      if (building.fit === 'command') { put('weapon-rack', 1, 0, S); put('weapon-rack', 2, 0, S); put('radio-set', 4, 0, S); }
      else if (building.fit === 'fixer') { put('filing-cabinet', 1, 0, S); put('shelving', 2, 0, S); put('filing-cabinet', 3, 0, S); }
      else if (building.fit === 'salvage') { put('crate-stack', 1, 0); put('shelving', 2, 0, S); put('crate-stack', 3, 0); }
      else { put('shelving', 1, 0, S); put('shelving', 2, 0, S); put('shelving', 3, 0, S); }
      put('storage-locker', 6, 0, S); put('contract-board', 8, 0, S); put('notice-board', 10, 0, S); put('security-camera', 11, 0, S);
      const front = building.fit === 'command' ? 'map-table' : building.fit === 'fixer' ? 'desk' : 'counter';
      put(front, 1, 3); put(front, 2, 3); if (front === 'counter') put(front, 3, 3);
      put(building.mail ?? 'market-mailbox', 9, 3);
      put(building.fit === 'command' ? 'desk' : 'table', 10, 6); put('chair', 10, 5, S);
      if (building.fit === 'fixer') put('sofa', 0, 6, 'east');
      if (building.fit === 'salvage') put('crate-stack', 0, 6);
      person(0, 2, 2); person(1, 8, 5);
      out.anchors[building.anchor ?? 'outpost'] = { dx: 6, dy: 2 };
      break;
    case 'shop':
      if (building.fit === 'arcade') {
        for (const dx of [1, 2, 3, 4]) put('arcade-cabinet', dx, 0, S);
        if (building.neon) put('neon-sign-cyan', 6, 0, S);
        put('notice-board', 7, 0, S); put('vending-machine', 9, 0, S);
        for (const dy of [2, 3, 4]) put('arcade-cabinet', 11, dy, 'west');
        put('counter', 7, 3); put('counter', 8, 3);
        person(0, 8, 2); person(1, 3, 5);
        break;
      }
      if (building.fit === 'bakery') {
        put('bread-oven', 1, 0, S); put('bread-oven', 2, 0, S); put('bread-rack', 4, 0, S); put('bread-rack', 5, 0, S);
        put('notice-board', 7, 0, S);
        put('bread-rack', 11, 2, 'west'); put('bread-rack', 11, 3, 'west');
        put('counter', 1, 3); put('counter', 2, 3); put('counter', 3, 3);
        put('table', 8, 5); put('chair', 8, 4, S);
        person(0, 2, 2); person(1, 10, 5);
        break;
      }
      put('shelving', 1, 0, S); put('shelving', 2, 0, S); put('shelving', 3, 0, S); put('shelving', 4, 0, S);
      put('notice-board', 6, 0, S); if (building.neon) put('neon-sign-cyan', 8, 0, S);
      put('vending-machine', 11, 0, S);
      put('counter', 1, 3); put('counter', 2, 3); put('counter', 3, 3);
      put('table', 9, 5); put('chair', 9, 4, S);
      person(0, 2, 2); person(1, 10, 3);
      break;
    case 'canteen':
      if (building.fit === 'bar') {
        put('bar-back', 1, 0, S); put('bar-back', 2, 0, S); put('bar-back', 3, 0, S);
        if (building.neon) put('bar-sign', 6, 0, S);
        put('ward-cooker', 11, 0);
        put('counter', 1, 3); put('counter', 2, 3); put('counter', 3, 3);
        put('bar-stool', 1, 4, 'north'); put('bar-stool', 2, 4, 'north'); put('bar-stool', 3, 4, 'north');
        if (building.wall === 'brick') put('sofa', 0, 6, 'east');
        else put('arcade-cabinet', 0, 6, 'east');
        put('table', 8, 3); put('chair', 8, 2, S); put('chair', 8, 4, 'north'); put('table', 10, 3); put('chair', 10, 2, S); put('table', 9, 6); put('chair', 9, 5, S);
        person(0, 2, 2); person(1, 7, 5);
        break;
      }
      put('ward-cooker', 1, 0); put('shelving', 3, 0, S); if (building.neon) put('neon-sign', 6, 0, S);
      put('vending-machine', 11, 0, S);
      put('counter', 1, 3); put('counter', 2, 3); put('counter', 3, 3);
      put('table', 8, 3); put('chair', 8, 2, S); put('table', 10, 3); put('chair', 10, 2, S); put('table', 9, 6); put('chair', 9, 5, S);
      person(0, 2, 2); person(1, 7, 5);
      break;
    case 'workshop':
      put('ward-refinery', 1, 1); put('ward-fabricator', 4, 1); put('ward-synthesiser', 7, 1);
      put('shelving', 10, 0, S); put('shelving', 11, 0, S);
      put('table', 10, 5); put('chair', 10, 4, S);
      person(0, 2, 4); person(1, 8, 4);
      break;
    case 'clinic':
      put('bed', 1, 0); put('bed', 3, 0); put('bed', 5, 0); put('bed', 1, 5);
      put('shelving', 10, 0, S); put('shelving', 11, 0, S);
      put('lab-bench', 8, 3);
      person(0, 9, 4); person(1, 3, 3);
      break;
    case 'dormitory':
      for (const dx of [1, 3, 5, 7, 9, 11]) put('bed', dx, 0);
      put('bed', 1, 5); put('bed', 3, 5); put('bed', 9, 5); put('bed', 11, 5);
      put('storage-locker', 0, 3, 'east');
      person(0, 6, 3); person(1, 8, 3);
      beasts([[6, 3], [2, 3], [10, 3]]);
      break;
    case 'containment': {
      const cell = building.cell ?? 'containment-cell';
      put(cell, 1, 1); put(cell, 4, 1); put(cell, 7, 1);
      put('keycard-reader', 11, 0, S); put('security-camera', 0, 0, S);
      put('lab-bench', 10, 4);
      person(0, 9, 5); person(1, 2, 5);
      beasts([[2, 5], [9, 6], [3, 4]]);
      if (building.elite) out.elites.push({ creature: building.elite, dx: 6, dy: 4 });
      break;
    }
    case 'headhouse':
      put(building.lift ?? 'lift-door', 5, 0, S); put('notice-board', 2, 0, S); put('vending-machine', 8, 0, S); put('security-camera', 11, 0, S);
      put('street-bench', 2, 4, 'north');
      put('table', 9, 3); put('chair', 9, 2, S);
      person(0, 8, 5); person(1, 3, 6);
      beasts([[9, 6], [2, 6]]);
      out.anchors[building.anchor ?? 'lift-arrival'] = { dx: 5, dy: 2 };
      break;
    case 'lab':
      if (building.fit === 'watch' || building.fit === 'reading') {
        if (building.fit === 'watch') {
          put('radio-set', 1, 0, S); put('radio-set', 2, 0, S); put('filing-cabinet', 9, 0, S); put('filing-cabinet', 10, 0, S);
          put('map-table', 4, 3); put('map-table', 5, 3);
          put('desk', 8, 3); put('desk', 9, 3); put('chair', 8, 2, S); put('chair', 9, 2, S);
          put('lab-bench', 1, 3);
        } else {
          put('shelving', 1, 0, S); put('shelving', 2, 0, S); put('shelving', 3, 0, S); put('shelving', 8, 0, S); put('shelving', 9, 0, S); put('shelving', 10, 0, S);
          put('table', 3, 4); put('table', 4, 4); put('chair', 3, 3, S); put('chair', 4, 3, S); put('chair', 3, 5, 'north'); put('table', 8, 4); put('chair', 8, 3, S);
          put('filing-cabinet', 11, 3, 'west'); put('filing-cabinet', 11, 4, 'west');
        }
        for (const [index, node] of (building.nodes ?? []).entries()) put(node, index === 0 ? 10 : 1, 6);
        person(0, 6, 2); person(1, 3, 6);
        beasts([[7, 5], [2, 2]]);
        break;
      }
      put('lab-bench', 2, 3); put('lab-bench', 3, 3); put('lab-bench', 4, 3); put('lab-bench', 5, 3);
      put('shelving', 9, 0, S); put('shelving', 10, 0, S); put('shelving', 11, 0, S);
      for (const [index, node] of (building.nodes ?? []).entries()) put(node, index === 0 ? 10 : 1, index === 0 ? 5 : 6);
      person(0, 7, 2); person(1, 3, 6);
      beasts([[8, 5], [2, 1]]);
      break;
    case 'office':
      if (building.fit === 'records') {
        for (const dx of [1, 2, 3, 4]) put('filing-cabinet', dx, 0, S);
        put('notice-board', 6, 0, S); put('storage-locker', 9, 0, S); put('security-camera', 11, 0, S);
        put('desk', 3, 3); put('desk', 4, 3); put('chair', 3, 2, S); put('chair', 4, 2, S);
        put('filing-cabinet', 11, 2, 'west'); put('filing-cabinet', 11, 3, 'west'); put('desk', 8, 4);
      } else if (building.fit === 'lobby') {
        put('pot-plant', 1, 0); put('notice-board', 6, 0, S); put('storage-locker', 9, 0, S); put('security-camera', 11, 0, S); put('pot-plant', 10, 0);
        put('desk', 4, 2); put('desk', 5, 2); put('desk', 6, 2);
        put('sofa', 0, 4, 'east'); put('sofa', 0, 5, 'east'); put('sofa', 11, 4, 'west'); put('sofa', 11, 5, 'west');
      } else if (building.fit === 'courier') {
        put('parcel-shelf', 1, 0, S); put('parcel-shelf', 2, 0, S); put('parcel-shelf', 3, 0, S); put('notice-board', 6, 0, S); put('storage-locker', 9, 0, S); put('security-camera', 11, 0, S);
        put('parcel-shelf', 0, 3, 'east'); put('parcel-shelf', 0, 4, 'east');
        put('counter', 7, 3); put('counter', 8, 3); put('counter', 9, 3);
        put('crate-stack', 10, 6); put('crate-stack', 2, 6);
      } else if (building.fit === 'command') {
        put('radio-set', 1, 0, S); put('weapon-rack', 2, 0, S); put('weapon-rack', 3, 0, S); put('notice-board', 6, 0, S); put('storage-locker', 9, 0, S); put('security-camera', 11, 0, S);
        put('map-table', 3, 3); put('map-table', 4, 3); put('desk', 9, 4); put('chair', 9, 3, S);
      } else {
        put('shelving', 1, 0, S); put('shelving', 2, 0, S); put('notice-board', 6, 0, S); put('storage-locker', 9, 0, S); put('security-camera', 11, 0, S);
        put('table', 3, 3); put('table', 4, 3); put('chair', 3, 2, S); put('chair', 4, 2, S);
      }
      if (building.lift) {
        out.late.push({ object: building.lift, dx: 7, dy: 0, facing: S, after: out.objects.findIndex((object) => object.object === 'storage-locker') });
        out.anchors[building.anchor ?? 'lift-arrival'] = { dx: 7, dy: 2 };
      }
      if (building.fit === 'lobby') person(0, 5, 1);
      else if (building.fit === 'courier') person(0, 8, 2);
      else if (building.fit === 'command') person(0, 4, 2);
      else person(0, 8, 3);
      person(1, 2, 5);
      beasts([[9, 5], [2, 5]]);
      break;
    case 'home':
      put('bed', 1, 0); put('washer', 4, 0, S); put('shelving', 6, 0, S);
      put('table', 5, 3); put('chair', 5, 2, S);
      person(0, 2, 3);
      break;
    case 'hall':
      if (building.fit === 'chapel' || building.fit === 'vigil') {
        put('altar', 5, 0, S); put('notice-board', 10, 0, S);
        if (building.fit === 'chapel') {
          put('candle-stand', 3, 0); put('candle-stand', 8, 0);
          for (const dy of [3, 5]) for (const dx of [1, 2, 3, 8, 9, 10]) put('pew', dx, dy, 'north');
        } else {
          put('candle-stand', 3, 0); put('candle-stand', 8, 0); put('candle-stand', 1, 1); put('candle-stand', 10, 1); put('candle-stand', 2, 2); put('candle-stand', 9, 2);
          for (const dx of [1, 2, 3, 8, 9, 10]) put('pew', dx, 5, 'north');
        }
        person(0, 6, 2); person(1, 4, 2);
        break;
      }
      put('notice-board', 5, 0, S); put('table', 6, 1);
      for (const [dx, dy] of [[2, 4], [3, 4], [9, 4], [10, 4], [2, 6], [9, 6]] as const) put('street-bench', dx, dy, 'north');
      person(0, 6, 2); person(1, 4, 2);
      break;
    case 'yard': {
      const garden = building.theme === 'garden';
      if (!garden) { put('flood-mast', 1, 1); put('bollard', w - 2, h - 2); put('flood-mast', w - 2, 1); }
      put('barricade', Math.floor(w / 2) + 4, h - 3); put('barricade', 3, h - 3);
      if (garden) { put('allotment-bed', 2, 2); put('allotment-bed', w - 4, h - 2); put('reed-bed', Math.floor(w / 2), 2); }
      const spots: [number, number][] = [];
      for (let dy = 4; dy < h - 2; dy += 4) for (let dx = 5; dx < w - 4; dx += 6) spots.push([dx, dy]);
      beasts(spots);
      break;
    }
  }
  return out;
}
