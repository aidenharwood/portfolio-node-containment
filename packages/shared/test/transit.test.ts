import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { findTramIssues, GAME_CONTENT, isStationKnown, resolveLevel, tramStops, type DistrictDefinition, type GameContent, type LevelDefinition } from '../src/index.ts';
import { furnish } from '../src/content/districts/furnish.ts';
import { findPlacementIssues } from '../src/content/placementIntegrity.ts';
import { drawBlueprint, room } from '../src/world/blueprint.ts';

const TRAM_CAR_PIECES = ['tram-car-nose-left', 'tram-car-nose-right', 'tram-car-door', 'tram-car-window'];

const piecesOf = (assemblyId: string): string[] => [...new Set(Object.values(GAME_CONTENT.assemblies.get(assemblyId)?.pieces ?? {}).map((piece) => piece.objectId))].sort();

describe('transit catalog', () => {
  test('the shipped assemblies include the tram car built from its four car pieces, each boarding the tram', () => {
    assert.deepEqual(piecesOf('tram-car'), [...TRAM_CAR_PIECES].sort());
    for (const objectId of TRAM_CAR_PIECES) {
      const definition = GAME_CONTENT.worldObjects.get(objectId);
      assert.ok(definition?.blocksMovement, objectId);
      assert.ok(definition?.interactions.some((interaction) => interaction.verb === 'Board' && interaction.effects.some((effect) => effect.type === 'openTramMap')), objectId);
      if (objectId !== 'tram-car-door') assert.equal(definition?.countsAs, 'tram-car-door');
    }
  });

  test('a transit terminal can hold the tram car and benches without placement issues', () => {
    const plan = drawBlueprint({ width: 30, height: 22 }, [room('terminal', 1, 1, 24, 18, 'plating')]);
    const raw: DistrictDefinition = {
      id: 'test-terminal',
      name: 'Test Terminal',
      subtitle: '',
      map: plan.map,
      rooms: plan.rooms,
      exits: plan.exits,
      ambience: { darkness: 0.5, tint: '#000000', fog: '#000000' },
      areas: [],
      npcs: [],
      objects: [
        { instanceId: 'bench-a', objectId: 'street-bench', position: plan.at('terminal', 4, 6), facing: 'south' },
        { instanceId: 'bench-b', objectId: 'street-bench', position: plan.at('terminal', 14, 6), facing: 'south' },
      ],
      assemblies: [{ instanceId: 'car', assemblyId: 'tram-car', position: plan.at('terminal', 8, 14), facing: 'north' }],
      lights: [],
    };
    const district = furnish(plan, raw, { terminal: 'transit' });
    const level: LevelDefinition = {
      id: 'test-terminal-level',
      name: 'Test',
      depth: 0,
      districts: [{ districtId: district.id, origin: { x: 0, y: 0 } }],
      connectors: [],
      spawn: { districtId: district.id, position: plan.at('terminal', 10, 10) },
    };
    const districts = new Map([[district.id, district]]);
    const resolved = resolveLevel(level, districts, GAME_CONTENT.assemblies);
    assert.equal(resolved.objects.filter((object) => object.instanceId.startsWith('car/')).length, 12);
    const content = { ...GAME_CONTENT, districts, levels: new Map([[level.id, resolved]]), levelOfDistrict: new Map([[district.id, level.id]]) } as GameContent;
    assert.deepEqual(findPlacementIssues(content), []);
  });
});

describe('the Night Express', () => {
  const network = GAME_CONTENT.tram;

  test('runs from the Spill through Central to Floodline on sound track', () => {
    assert.deepEqual([...network.lines.keys()], ['night-express']);
    assert.deepEqual([...network.stations.values()].map(({ id, levelId }) => [id, levelId]), [['spill-station', 'floodline'], ['central-station', 'floodline'], ['floodline-station', 'floodline']]);
    assert.equal(tramStops(network, 'spill-station', 'central-station'), 1);
    assert.equal(tramStops(network, 'spill-station', 'floodline-station'), 2);
    assert.deepEqual(findTramIssues(GAME_CONTENT), []);
  });

  test('is known to a new arrival at Central and Floodline, but at the Spill only once they walk into the terminal', () => {
    assert.deepEqual([...network.stations.keys()].filter((stationId) => isStationKnown(network, stationId, () => false)), ['central-station', 'floodline-station']);
  });
});
