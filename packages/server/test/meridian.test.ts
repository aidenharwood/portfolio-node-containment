import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDefaultDraft, GAME_CONTENT as content, tramStationFlag, type TilePoint } from '@containment/shared';
import { BLOCK_TWELVE_GATE, CENTRAL, FLOODLINE, HEADHOUSE, OUTFALL_LANDING, RETURN_TO_SENDER, RINSE_ROW_LANDING, RIVERSIDE_JETTY, THE_THIRD_BOAT } from '../../shared/src/content/meridian/places.ts';
import { createCharacterRecord } from '../src/characters/characterFactory.ts';
import { released } from './support/released.ts';
import { createHarness } from './support/testHarness.ts';

const city = content.levels.get(FLOODLINE)!;

function rider(...finished: readonly string[]) {
  const h = createHarness({ content, prepare: () => released(createCharacterRecord({ ...createDefaultDraft(), name: 'Dawn Watch' }, { id: 'watch', accountId: 'keeper' }, content), ...finished) });
  const ride = (objectId: string, verb: string): string => {
    const placed = city.objects.find((object) => object.objectId === objectId)!;
    const { grid } = h.gameplay.world.levelOf(h.player);
    const size = content.worldObjects.get(objectId)!.footprint ?? { width: 1, height: 1 };
    const beside = [-1, size.height].flatMap((down) => Array.from({ length: size.width }, (_, across) => ({ x: placed.position.x + across, y: placed.position.y + down }))).concat([-1, size.width].flatMap((across) => Array.from({ length: size.height }, (_, down) => ({ x: placed.position.x + across, y: placed.position.y + down }))));
    h.gameplay.teleport(h.player, { levelId: city.id, position: beside.find((point) => grid.isWalkable(point))! });
    h.interactWithObject(placed.instanceId, content.worldObjects.get(objectId)!.interactions.findIndex((interaction) => interaction.verb === verb));
    return h.sink.last('notice')?.text ?? '';
  };
  const isAt = (districtId: string, point: TilePoint): void => assert.deepEqual(h.player.position, city.layout.toLevelPoint(districtId, point));
  return { ride, isAt };
}

test('the inspection line is for parcels until Ivo hands over the key, and then runs both ways', () => {
  assert.match(rider().ride('service-line', 'Ride to W1'), /For parcels only/);
  const { ride, isAt } = rider(RETURN_TO_SENDER);
  ride('service-line', 'Ride to W1');
  isAt(FLOODLINE, HEADHOUSE);
  ride('return-line', 'Ride to Floodline');
  isAt(FLOODLINE, BLOCK_TWELVE_GATE);
});

test('the riverbus crosses for anybody, and the Constance calls at all three piers for those who rang her in', () => {
  const stranger = rider();
  stranger.ride('ferry', 'Ride to the Outfall');
  stranger.isAt(FLOODLINE, OUTFALL_LANDING);
  assert.match(stranger.ride('ferry', 'Board the Constance for Riverside'), /there is no boat/);
  const { ride, isAt } = rider(THE_THIRD_BOAT);
  ride('ferry', 'Board the Constance for Riverside');
  isAt(CENTRAL, RIVERSIDE_JETTY);
  ride('ferry-central', 'Board the Constance for Outfall Quay');
  isAt(FLOODLINE, OUTFALL_LANDING);
  ride('ferry-east', 'Board the Constance for Riverside');
  isAt(CENTRAL, RIVERSIDE_JETTY);
  ride('ferry-central', 'Board the Constance for Rinse Row');
  isAt(FLOODLINE, RINSE_ROW_LANDING);
});

test('the Night Express takes a new recruit to the Spill and back once they have found its platform', () => {
  const home=content.tram.stations.get('floodline-station')!;
  const spill=content.tram.stations.get('spill-station')!;
  const h=createHarness({content,prepare:()=>({
    ...createCharacterRecord({...createDefaultDraft(),name:'Night Shift'},{id:'ride',accountId:'rider'},content),
    location:{levelId:home.levelId,position:home.platformPoint},
  })});
  const car=content.levels.get(home.levelId)!.objects.find(o=>o.instanceId.includes('floodline-car/2,0'))!;
  h.interactWithObject(car.instanceId);
  assert.equal(h.sink.last('tram.mapOpened')?.stationId,home.id);
  h.send({type:'tram.board',destinationStationId:spill.id});
  const undiscovered=h.player.activity;
  assert.equal(undiscovered,null);
  h.player.update({flags:[...h.player.record.flags,tramStationFlag(spill.id)]});
  for(const stop of [spill,home]) {
    h.send({type:'tram.board',destinationStationId:stop.id});
    assert.equal(h.player.activity?.kind,'tram');
    h.ticksUntil(()=>h.sink.last('tram.arrived')?.stationId===stop.id,40);
    assert.equal(h.player.levelId,stop.levelId);
    assert.deepEqual(h.player.position,stop.platformPoint);
  }
});
