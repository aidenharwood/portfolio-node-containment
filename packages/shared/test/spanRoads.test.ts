import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LAYOUT_SOURCES } from '../src/content/districts/layouts/index.ts';
import { placeById, regionAtSquare, SEAMS, SQUARE } from '../../../scripts/span/atlas.ts';
import { seamEdges } from '../../../scripts/span/plan.ts';
import { ROAD_SURFACES, ROADS } from '../../../scripts/span/roads.ts';

interface Patch {
  readonly kind: string;
  readonly rect?: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly tile?: string;
}

interface Square {
  readonly region: string;
  readonly square?: { readonly column: number; readonly row: number };
  readonly steps: readonly Patch[];
}

const regionCodeOf = (place: string): string => {
  const spec = placeById(place);
  return regionAtSquare(spec.column, spec.row)!.code;
};

const roadTiles = (): Map<string, string> => {
  const tiles = new Map<string, string>();
  for (const source of Object.values(LAYOUT_SOURCES) as Square[]) {
    const surface = ROAD_SURFACES[source.region];
    if (!source.square || !surface) continue;
    for (const step of source.steps) {
      if (step.kind !== 'patch' || step.tile !== surface.tile || !step.rect) continue;
      for (let y = step.rect.y; y < step.rect.y + step.rect.height; y++) for (let x = step.rect.x; x < step.rect.x + step.rect.width; x++) {
        tiles.set(source.square.column * SQUARE + x + ',' + (source.square.row * SQUARE + y), source.region);
      }
    }
  }
  return tiles;
};

test('every Seam has a road planned across it between towns of its two regions', () => {
  for (const seam of SEAMS) {
    const [a, b] = seam.between;
    const crossing = ROADS.some(([from, to]) => {
      const ends = [regionCodeOf(from), regionCodeOf(to)].sort().join('');
      return ends === [a, b].sort().join('');
    });
    assert.ok(crossing, 'no road crosses the ' + a + '-' + b + ' Seam');
  }
});

test('every Seam has road surface laid up to it on both sides, each in its own region\'s surface', () => {
  const tiles = roadTiles();
  const edges = seamEdges();
  SEAMS.forEach((seam, index) => {
    const crossed = edges.filter((edge) => edge.seam === index).some((edge) => {
      for (let along = edge.from; along < edge.to; along++) {
        const at = (offset: number): string | undefined => tiles.get(edge.vertical ? edge.line + offset + ',' + along : along + ',' + (edge.line + offset));
        const before = [-2, -3, -4].map(at).find(Boolean);
        const after = [1, 2, 3].map(at).find(Boolean);
        if (before && after && before !== after) return true;
      }
      return false;
    });
    assert.ok(crossed, 'no road meets the ' + seam.between.join('-') + ' Seam from both sides');
  });
});
