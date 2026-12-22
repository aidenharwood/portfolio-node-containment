import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, Group, Mesh, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { GameRenderer } from '../src/render/gameRenderer.ts';

// Exercise actual Three.js intersections without requiring a WebGL context.
test('a cutaway tower cannot intercept the scanner, ground or a near miss', () => {
  const object = (instanceId:string, z:number) => {
    const group=new Group();
    group.position.z=z;
    group.userData.pick={kind:'object',instanceId};
    group.add(new Mesh(new BoxGeometry()));
    group.updateMatrixWorld();
    return {instanceId, group, height:1, ground:0, definition:{interactions:[{}]}, placement:{position:{x:0,y:z}}};
  };
  const tower=object('tower',-2);
  const scanner=object('scanner',-6);
  const objects=new Map([tower,scanner].map(view=>[view.instanceId,view]));
  const renderer=Object.assign(Object.create(GameRenderer.prototype), {
    canvas:{clientWidth:390,clientHeight:740}, cameraRig:{camera:new PerspectiveCamera(40,390/740)},
    raycaster:new Raycaster(), street:{objects}, upper:null, entities:new Map(), groundItems:{pickables:()=>[]},
    world:{groundItems:new Map(),walkTargetFor:(tile:unknown)=>tile},
    groundHit:()=>new Vector3(0,-9,-2), project:()=>({x:195,y:370,visible:true}),
  });
  assert.equal(renderer.pick(195,370).instanceId,'tower');
  tower.group.visible=false;
  assert.equal(renderer.pick(195,370).instanceId,'scanner');
  objects.delete('scanner');
  assert.deepEqual(renderer.pickAll(195,370),[{kind:'tile',tile:{x:0,y:-2}}]);
});
