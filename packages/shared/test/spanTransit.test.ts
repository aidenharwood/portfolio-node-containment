import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findTramIssues, GAME_CONTENT, isStationKnown, tramStops, type TilePoint } from '../src/index.ts';

const network = GAME_CONTENT.tram;
const CITY_STATIONS = ['spill-station', 'floodline-station'];

test('two coast lines and the Night Express run through six coast terminals and two in the city', () => {
  assert.deepEqual([...network.lines.keys()], ['ring-line', 'spindle-funicular', 'night-express']);
  assert.equal(network.stations.size, 8);
  assert.deepEqual(findTramIssues(GAME_CONTENT), []);
  for (const station of network.stations.values()) assert.equal(station.levelId, CITY_STATIONS.includes(station.id) ? 'floodline' : 'overworld', station.id);
});

test('a recruit knows only Lantern Quay and Floodline until they walk into another terminal', () => {
  const known = [...network.stations.keys()].filter((stationId) => isStationKnown(network, stationId, () => false));
  assert.deepEqual(known, ['kestrel-commons-station', 'floodline-station']);
});

test('the Night Express joins the city to the coast', () => {
  assert.equal(tramStops(network, 'floodline-station', 'kestrel-commons-station'), 1);
  assert.equal(tramStops(network, 'spill-station', 'kestrel-commons-station'), 2);
});

test('the Choir changes between the Ring Line and the Funicular', () => {
  assert.equal(tramStops(network, 'kestrel-commons-station', 'choir-halt'), 4);
  assert.equal(tramStops(network, 'choir-halt', 'last-post-funicular'), 1);
  assert.equal(tramStops(network, 'kestrel-commons-station', 'last-post-funicular'), null);
});

interface FreeEnd {
  readonly tiles: readonly [TilePoint, TilePoint];
  readonly outward: TilePoint;
}

const TRACK_STUB = 3;

function freeTrackEnds(): FreeEnd[] {
  const { layout } = GAME_CONTENT.levels.get('overworld')!;
  const isTrack = (x: number, y: number): boolean => layout.tileAt({ x, y }) === 'track';
  const ends: FreeEnd[] = [];
  for (let y = 0; y < layout.height; y++) for (let x = 0; x < layout.width; x++) {
    if (!isTrack(x, y)) continue;
    for (const out of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
      const side = out.x === 0 ? { x: 1, y: 0 } : { x: 0, y: 1 };
      const track = (along: number, across: number): boolean => isTrack(x + out.x * along + side.x * across, y + out.y * along + side.y * across);
      if (track(1, 0) || track(1, 1)) continue;
      const straight = Array.from({ length: TRACK_STUB }, (_, depth) => -depth).every((along) => track(along, 0) && track(along, 1) && !track(along, -1) && !track(along, 2));
      if (straight) ends.push({ tiles: [{ x, y }, { x: x + side.x, y: y + side.y }], outward: out });
    }
  }
  return ends;
}

test('every free end of the drawn track stops at a lit buffer on a ballast apron with warning boards', () => {
  const level = GAME_CONTENT.levels.get('overworld')!;
  const ends = freeTrackEnds();
  const corners = ends.map(({ tiles: [first] }) => first.x + ',' + first.y).sort();
  assert.deepEqual(corners, ['528,756', '596,436', '991,436']);
  const facings: Readonly<Record<string, string>> = { '1,0': 'west', '-1,0': 'east', '0,1': 'north', '0,-1': 'south' };
  for (const { tiles, outward } of ends) {
    for (const tile of tiles) {
      const where = tile.x + ',' + tile.y;
      const piece = level.objects.find((object) => object.position.x === tile.x && object.position.y === tile.y);
      const definition = GAME_CONTENT.worldObjects.get(piece?.objectId ?? '');
      assert.ok(piece && piece.objectId.startsWith('buffer-stop-'), where + ' has no buffer stop');
      assert.equal(piece.facing, facings[outward.x + ',' + outward.y], where + ' buffer faces away from the track');
      assert.ok(definition?.light, where + ' has no end lamp');
      assert.equal(level.layout.tileAt({ x: tile.x + outward.x, y: tile.y + outward.y }), 'gravel', where + ' has no apron');
    }
    const boards = level.objects.filter((object) => object.objectId === 'track-end-board' && Math.max(Math.abs(object.position.x - tiles[0].x), Math.abs(object.position.y - tiles[0].y)) <= 4);
    assert.equal(boards.length, 2, 'warning boards at ' + tiles[0].x + ',' + tiles[0].y);
  }
});
