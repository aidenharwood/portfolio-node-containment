import { Group } from 'three';
import { VOXEL_EMISSIVE as glow } from '../voxel/voxelKinds.ts';
import { ACTOR_OPTIONS, createVoxelObject } from '../voxel/voxelMaterials.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import { CHARACTER_VOXEL_SIZE } from '../world/worldScale.ts';
import { swingCurve, type EntityRig } from './entityRig.ts';

const ink = 0x192e49, shell = 0xffe9b6, brass = 0xf1aa3c, coral = 0xe8572d, aqua = 0x58fff1;
type Species = 'watchSnail' | 'choirRay' | 'mirrorCrab' | 'lanternJelly';

function animal(species: Species): VoxelModel {
  const m = new VoxelModel();
  if (species === 'watchSnail') {
    m.fill(-4,0,-8,4,3,7,ink).fill(-3,2,3,3,7,7,coral);
    for (let y=3; y<16; y++) for (let z=-9; z<5; z++) {
      const r = Math.hypot(y-9,z+2);
      if (r > 6.5) continue;
      const x = Math.round(Math.sqrt(46-r*r));
      m.fill(-x,y,z,x,y,z,r<2 ? ink : Math.floor(r*1.4+Math.atan2(y-9,z+2)/Math.PI)%2 ? coral : brass);
    }
    for (const x of [-3,3]) m.fill(x,7,6,x,10,6,ink).set(x,10,7,aqua,glow);
    m.fill(-2,9,3,2,12,8,brass).fill(-1,10,9,1,11,9,ink);
  } else if (species === 'choirRay') {
    for (let x=-14; x<=14; x++) {
      const w = Math.abs(x);
      const y = 4 + Math.round(w*w/40);
      const z = 7 - Math.floor(w/2);
      m.fill(x,y-1,-z,x,y,z,w%5 === 4 ? aqua : 0x297dba);
      m.set(x,y,z,shell);
    }
    m.fill(-3,3,-6,3,6,6,ink).fill(-2,5,-5,2,7,3,0x499dd4);
    for (const x of [-3,3]) m.fill(x,5,6,x,6,7,aqua,glow);
    m.fill(0,4,-17,0,4,-6,ink).fill(0,4,-19,0,4,-16,aqua,glow);
  } else if (species === 'mirrorCrab') {
    for(let y=3;y<=11;y++) {
      const r = 8 - Math.floor((y-3)**2/13);
      m.fill(-r,y,1-r,r,y,r-1,y%3 === 0 ? 0x9e85df : 0x544a99);
    }
    m.fill(-2,11,-2,2,12,2,0xc9a0ff,glow);
    for(const s of [-1,1]) {
      for(const z of [-5,-2,1]) m.fill(s*6,3,z,s*10,4,z,ink).fill(s*10,0,z,s*11,3,z,0x795b98);
      m.fill(s*4,6,4,s*4,10,5,ink).set(s*4,10,6,aqua,glow);
      m.fill(s*6,5,3,s*10,6,7,ink).fill(s*8,4,7,s*12,8,9,brass);
      for(const x of [8,12]) m.fill(s*x,5,10,s*x,7,12,shell);
    }
  } else {
    for (let y=6;y<=14;y++) {
      const r = 8 - Math.floor((y-6)**2 / 9);
      for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++) {
        const d = Math.hypot(x,z);
        if (d <= r) m.set(x,y,z,y === 6 ? coral : d > r-1.7 ? brass : shell, y===6 || y===14 ? glow : undefined);
      }
    }
    for (let i=0;i<8;i++) {
      const x=Math.round(Math.cos(i*Math.PI/4)*5), z=Math.round(Math.sin(i*Math.PI/4)*5);
      m.fill(x,i%3,z,x,6,z,i%2 ? coral : shell);
    }
    m.fill(-3,7,7,3,10,8,ink);
    for(const x of [-2,2]) m.set(x,9,9,0xffc94a,glow);
  }
  return m;
}

function factory(species: Species): () => EntityRig {
  const floats = species === 'choirRay' || species === 'lanternJelly';
  let mesh: ReturnType<VoxelModel['mesh']> | undefined;
  return () => {
    mesh ??= animal(species).mesh(CHARACTER_VOXEL_SIZE,[0,0,0]);
    const root = new Group();
    const body = createVoxelObject(mesh, ACTOR_OPTIONS);
    root.add(body);
    return {
      root, height: floats ? 1.15 : 0.8, airborne: floats,
      animate(pose) {
        const beat = Math.sin(pose.time*3);
        const strike = swingCurve(pose.attackProgress);
        const recoil = swingCurve(pose.hurtProgress);
        const step = pose.moving ? Math.sin(pose.walkPhase*Math.PI) : 0;
        body.position.set(0, floats ? 0.4 + beat*0.08 : Math.abs(step)*0.04, strike*0.3 - recoil*0.06);
        body.rotation.x = -strike*0.22 + recoil*0.16;
        body.rotation.z = floats ? beat*0.11 : step*0.13;
        if (species === 'lanternJelly') body.scale.set(1-beat*0.055,1+beat*0.1,1-beat*0.055);
      },
    };
  };
}

export const REEF_CREATURES = {
  watchSnail: factory('watchSnail'), choirRay: factory('choirRay'),
  mirrorCrab: factory('mirrorCrab'), lanternJelly: factory('lanternJelly'),
};
