import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TileLayout, TileRect } from '@containment/shared';
import { LiquidSurface, OPEN_WATER_REACH, STILLWATER_WATER } from '../src/render/world/liquidSurface.ts';
import { FloodlineHarbour } from '../src/render/world/floodlineHarbour.ts';
import './support/cache.ts';

const level: TileLayout = {
  width:96, height:80,
  tileAt:({x,y}) => x<0 || y<0 || x>=96 || y>=80 ? 'void' : x>=2 && y>=2 ? 'paving' : 'water',
  heightAt:() => 0,
};

function water(region: TileRect, ocean: boolean) {
  const surface = LiquidSurface.build(level,'water',region,STILLWATER_WATER,ocean);
  assert.ok(surface);
  const geo=surface.mesh.geometry;
  const position=geo.getAttribute('position');
  const depth=geo.getAttribute('depth');
  const vertices = new Map<string,number>();
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i)+0.5;
    const z=position.getZ(i)+0.5;
    vertices.set(x+','+z,depth.getX(i));
  }
  surface.dispose();
  return vertices;
}

test('the offshore mesh meets the original shore and the neighbouring perimeter chunk at the same depth', () => {
  const first = {x:0,y:0,width:32,height:32};
  const original=water(first,false);
  const extended=water(first,true);
  const next=water({...first,y:32},true);
  for(const [vertex,d] of original) assert.equal(extended.get(vertex),d,vertex);
  for (const x of [-OPEN_WATER_REACH,-4,-1,0,1]) {
    const key=x+',32';
    assert.ok(extended.has(key),key);
    assert.equal(extended.get(key),next.get(key),key);
  }
  assert.ok(!original.has('-1,0'));
  assert.ok(!extended.has('10,10'));
  assert.ok(water({x:64,y:64,width:32,height:16}, true).has(`${level.width + OPEN_WATER_REACH},${level.height + OPEN_WATER_REACH}`));
});

test('harbour launches stay in one continuous shipping lane outside the playable shore', () => {
  const harbour=new FloodlineHarbour(level);
  const boats=harbour.root.children.filter(child=>child.name==='harbour launch');
  assert.equal(boats.length,4);
  const previous=boats.map(boat=>boat.position.clone());
  for(let frame=1;frame<1600;frame++) {
    harbour.update(frame/10);
    for(const [i,boat] of boats.entries()) {
      const {x,z}=boat.position;
      const dx=Math.max(0,-0.5-x,x+0.5-level.width);
      const dz=Math.max(0,-0.5-z,z+0.5-level.height);
      assert.ok(Math.abs(Math.hypot(dx,dz)-7)<0.001);
      const delta=previous[i]!.distanceTo(boat.position);
      assert.ok(delta>0.26 && delta<0.28);
      previous[i]!.copy(boat.position);
    }
  }
  harbour.dispose();
});
