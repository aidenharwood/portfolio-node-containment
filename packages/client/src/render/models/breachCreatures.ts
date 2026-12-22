import { Group } from 'three';
import { VOXEL_EMISSIVE as glow } from '../voxel/voxelKinds.ts';
import { ACTOR_OPTIONS, createVoxelObject } from '../voxel/voxelMaterials.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import { CHARACTER_VOXEL_SIZE } from '../world/worldScale.ts';
import { swingCurve, type EntityRig } from '../actors/entityRig.ts';

const ink = 0x101123, steel = 0x405372, ceramic = 0xd1d9d7, red = 0xff243c, amber = 0xffa628;
type Species = 'needleTurret' | 'staticVeil' | 'riotFrame' | 'redaction' | 'strainer' | 'cinder' | 'monitor';

function subject(species: Species): VoxelModel {
  const m = new VoxelModel();
  if (species === 'strainer') {
    // Jointed outriggers and a ratchet jaw below a single sight.
    m.fill(-5,4,-6,5,11,5,steel).fill(-4,12,-5,4,13,3,ceramic)
      .fill(-5,3,6,5,10,7,ink).fill(-2,11,5,2,11,6,red,glow);
    for (let x=-4;x<=4;x+=2) m.fill(x,7,8,x,10,8,ceramic).fill(x+1,3,8,x+1,6,8,ceramic);
    for (const s of [-1,1]) for (const z of [-5,0,5]) {
      m.fill(s*5,6,z-1,s*8,8,z+1,ink).fill(s*8,2,z,s*9,7,z+1,steel)
        .fill(s*8,0,z,s*10,2,z+1,ink).set(s*9,6,z+2,amber,glow);
    }
  } else if (species === 'cinder') {
    m.fill(-4,6,-3,4,17,3,0x5a2632).fill(-3,19,-3,3,25,3,ink)
      .fill(-2,21,4,2,23,4,amber,glow).fill(-4,24,-3,4,25,5,0xb24a19);
    for(let y=9;y<=17;y+=3) m.fill(-3,y,4,3,y,4,0xff6115,glow);
    for(const s of [-1,1]) {
      m.fill(s*2,2,-2,s*3,7,2,ink).fill(s*4,14,-3,s*9,18,3,steel)
        .fill(s*7,7,-1,s*9,14,3,ink).fill(s*7,5,0,s*9,7,4,amber,glow);
      for(let i=0;i<4;i++) m.fill(s*(i+2),i*2,-1,s*(i+2),i*2+1,1,0xff6014,glow);
    }
  } else if (species === 'monitor') {
    m.fill(-8,7,-5,8,18,5,0x33142d).fill(-9,6,1,9,19,5,steel)
      .fill(-8,7,6,8,18,6,ink).fill(-7,8,7,7,17,7,0x601448);
    for(let x=-6;x<=6;x++){
      const h=3-Math.floor(Math.abs(x)/2);
      m.fill(x,13-h,8,x,13+h,8,0xff2876,glow);
    }
    m.fill(-1,10,9,1,16,9,ink).set(1,15,10,0xffffff,glow);
    for(const s of [-1,1]) for(let i=0;i<=6;i++) {
      m.set(s*(i+1),19+i,0,steel);
      m.fill(s*(3+Math.floor(i/2)),i,0,s*(4+Math.floor(i/2)),i,1,ink);
    }
  } else if (species === 'needleTurret') {
    m.fill(-4,4,-4,4,6,4,steel).fill(-2,7,-2,2,9,2,ink);
    for (const s of [-1,1]) {
      for (const t of [-1,1]) {
        m.fill(s*3,5,t*3,s*6,6,t*5,ink).fill(s*5,2,t*4,s*7,5,t*6,ceramic)
          .fill(s*6,0,t*5,s*8,1,t*7,ink).fill(s*6,3,t*7,s*7,3,t*7,red,glow);
      }
      m.fill(s*5,9,-4,s*7,13,3,steel).fill(s*5,10,4,s*6,11,10,ink)
        .fill(s*5,10,8,s*6,11,8,ceramic).set(s*6,11,11,red,glow);
    }
    m.fill(-4,9,-5,4,15,5,ceramic).fill(-3,16,-4,3,16,4,steel)
      .fill(-4,12,5,4,14,6,ink).fill(-3,13,7,3,13,7,amber,glow)
      .fill(-1,12,7,1,14,7,red,glow).set(0,13,8,0xfff3ca,glow)
      .fill(3,15,-4,3,19,-4,ink).set(3,20,-4,red,glow);
  } else if (species === 'staticVeil') {
    // Misregistered scan lines cut through a floating face.
    for (let y=0; y<21; y++) {
      const dx = y===8 ? -4 : y===14 ? 3 : 0;
      const w = y<8 ? 3+Math.floor(y/2) : y>17 ? 24-y : 7;
      const color = y%4 === 0 ? 0x2359c1 : 0x5591cf;
      m.fill(dx-w,y,-3,dx+w,y,2,ink).fill(dx-w+1,y,3,dx+w-1,y,4,color)
        .fill(dx-w+1,y,4,dx-w+1,y,5,0x48dbe7,glow);
      if (y===11 || y===12) for (const s of [-1,1]) {
        m.fill(s*2,y,5,s*5,y,5,ink).set(s*3,y,6,0x95ffff,glow);
      }
      if (y>=3 && y<=7) m.fill(dx-1,y,5,dx+1,y,5,ink);
      if (y%3===0) {
        const x = (y%2===0 ? 1 : -1)*(w+1);
        m.fill(x,y,0,x+dx+2,y,1,y%2===0 ? 0x466eff : 0x64ffff,glow);
      }
    }
  } else if (species === 'riotFrame') {
    m.fill(-4,10,-3,4,19,3,ink).fill(-6,16,-4,6,22,4,steel)
      .fill(-4,18,5,4,21,5,ceramic).fill(-2,18,6,2,18,6,0xc64bff,glow)
      .fill(-3,23,-3,3,29,3,ink).fill(-4,28,-4,4,30,4,ceramic)
      .fill(-3,26,4,3,26,4,0xda63ff,glow).fill(-1,23,4,1,25,5,steel);
    for (const s of [-1,1]) {
      m.fill(s,1,-2,s*4,11,2,ink).fill(s*2,2,-3,s*5,7,3,steel)
        .fill(s*2,6,4,s*5,8,4,ceramic).fill(s,0,-3,s*5,2,5,ink)
        .fill(s*5,20,-4,s*10,24,4,ceramic).fill(s*7,10,-2,s*9,19,3,ink)
        .fill(s*6,9,4,s*11,19,6,steel).fill(s*7,10,7,s*10,18,7,ink);
      for (let i=0; i<4; i++) m.fill(s*(7+i),11+i,8,s*(7+i),12+i,8,amber);
    }
  } else {
    // The eye is visible through a gap in the censor bars.
    for (let y=-7; y<=7; y++) {
      const w = 10-Math.abs(y);
      const dx = (y+7)*7%5-2;
      m.fill(dx-w,y+11,-3,dx+w,y+11,3,0x07050f);
      if (Math.abs(y)>4) m.fill(dx-w-4,y+11,4,dx+w+3,y+11,4,ink);
      for (let x=-8; x<=8; x++) {
        const d = Math.hypot(x,y);
        if (Math.abs(x)+Math.abs(y)*2>8) continue;
        if (d<2.7) m.set(x,y+11,6,ink);
        else m.set(x,y+11,5,d<3.8 ? amber : red,glow);
      }
    }
    m.set(-1,12,7,0xfffce5,glow);
    for (const s of [-1,1]) for (let i=0; i<10; i++) {
      const x = s*(6+Math.floor(i*0.7));
      const y = 9-i;
      m.fill(x,y,-1,x+s,y,0,ink).fill(-x,22-y,0,-x-s,22-y,1,ink);
      if (i%4===0) m.set(x,y,1,red,glow);
    }
  }
  return m;
}

function factory(species: Species): () => EntityRig {
  const floats = species === 'staticVeil' || species === 'redaction' || species === 'monitor' || species === 'cinder';
  let mesh: ReturnType<VoxelModel['mesh']> | undefined;
  return () => {
    mesh ??= subject(species).mesh(CHARACTER_VOXEL_SIZE,[0,0,0]);
    const root = new Group();
    const body = createVoxelObject(mesh, ACTOR_OPTIONS);
    root.add(body);
    return {
      root, height: species === 'riotFrame' ? 1.55 : floats ? 1.15 : 1.05, airborne: floats,
      animate(pose) {
        const beat = Math.sin(pose.time*3);
        const strike = swingCurve(pose.attackProgress);
        const recoil = swingCurve(pose.hurtProgress);
        const step = pose.moving ? Math.sin(pose.walkPhase*Math.PI) : 0;
        body.position.set(0, floats ? 0.4 + beat*0.08 : Math.abs(step)*0.04, strike*0.3 - recoil*0.06);
        body.rotation.x = -strike*0.22 + recoil*0.16;
        body.rotation.z = floats ? beat*0.11 : step*0.13;
        if (species === 'redaction') body.scale.set(1-beat*0.055,1+beat*0.1,1-beat*0.055);
      },
    };
  };
}

export const BREACH_CREATURES = {
  strainer: factory('strainer'), cinder: factory('cinder'), monitor: factory('monitor'),
  needleTurret: factory('needleTurret'), staticVeil: factory('staticVeil'),
  riotFrame: factory('riotFrame'), redaction: factory('redaction'),
};
