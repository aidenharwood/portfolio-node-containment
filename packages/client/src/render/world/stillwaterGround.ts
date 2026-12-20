import type { TileKindId } from '@containment/shared';
import type { VoxelCanvas } from '../voxel/denseVolume.ts';
import { jitter, noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import { TILE_RESOLUTION as R } from './worldScale.ts';
import { textCells } from '../models/glyphs.ts';

const ink=0x111626, edge=0x637389, warning=0xffad29, ice=0x6ff9ff, scarlet=0xff2444, bone=0xd3dde4;
const stencil = new Set(textCells('W1').map(({x,y})=>x+8*(4-y)));

// Steel inspection hatch. Three inward arrows mark the containment perimeter.
function seal(x:number,z:number,r:number):number {
  if (r>31) return r<34 ? ink : edge;
  if (r>28) return (Math.floor((Math.atan2(z,x)+Math.PI)*20)%2) ? warning : ink;
  if (r>25) return ink;
  if (r>23 || Math.abs(r-10)<0.85) return bone;
  const theta=Math.atan2(x,-z);
  const a=theta - Math.round(theta/(2*Math.PI/3))*2*Math.PI/3;
  const u=Math.abs(Math.sin(a)*r), v=Math.cos(a)*r;
  if (v>10 && v<23 && (u<1.5 || (u<v-10 && v<17))) return bone;
  if (r<9 && stencil.has(Math.floor((x+7)/2)+8*Math.floor((z+5)/2))) return ice;
  return 0x354051;
}

// The inlet, two feeds and the tank have their own decking. Keep the
// gallery bands readable even with point lights disabled on a phone.
function gallery(x:number,z:number) {
  if(z>=32) return {deck:0x304953,accent:ice};
  if(z<16 && x>=14 && x<=37) return {deck:0x452a42,accent:scarlet};
  return x<20 ? {deck:0x513d39,accent:0xff9922} :
         x>=32 ? {deck:0x21385c,accent:0x318bff} : {deck:0x334354,accent:ice};
}

function deck(kind:TileKindId,x:number,z:number,zone:ReturnType<typeof gallery>) {
  const u=x%R, v=z%R;
  const dx=x+0.5-26*R, dz=z+0.5-11.5*R;
  if(kind==='hazard') return (x+z)%8<4 ? warning : ink;
  if(kind==='grate') {
    if(u===0 || v===0) return edge;
    if(u===1 && v<5) return zone.accent;
    return (x+z)%3===0 ? 0x37425d : ink;
  }
  const r=Math.hypot(dx,dz);
  if(r<35) return seal(dx,dz,r);
  // Parallel bands mark the valve galleries and guide the walk back to the lift.
  if (z>=16*R && z<30*R && (Math.abs(x-10*R)<2 || Math.abs(x-42*R)<2) && v<6) return zone.accent;
  if (z>=33*R && z<40*R && Math.abs(Math.abs(dx)-16)<1 && v<6) return ice;
  if(u===0 || v===0) return ink;
  if(u===1 || v===1) return edge;
  if((u===2 || u===7) && (v===2 || v===7)) return 0x212937;
  return zone.deck;
}

export function paintStillwater(c:VoxelCanvas,kind:TileKindId,tx:number,ty:number):void {
  const wear=noise3(tx,ty,0,83);
  const zone=gallery(tx,ty);
  for(let x=tx*R;x<(tx+1)*R;x++) for(let z=ty*R;z<(ty+1)*R;z++) {
    c.set(x,0,z,ink);
    if (kind==='water' || kind==='coolant') continue;
    if (kind==='wall') {
      const f=x%8===0 || z%8===0;
      for(let y=1;y<=17;y++) {
        const lamp=y===14 && x%16<11 && z%16<11;
        const col=lamp || y===6 || y===7 ? zone.accent : y<5 || y===15 || f ? ink : y===17 ? edge : 0x41536a;
        c.set(x,y,z,col,lamp?VOXEL_EMISSIVE:undefined);
      }
      continue;
    }
    const color=deck(kind,x,z,zone);
    const lit=color===ice || color===scarlet || (color===zone.accent && (x+z)%16<4);
    c.set(x,1,z,lit ? color : jitter(jitter(color,0.026,wear),0.018,noise3(x,z,1)),lit?VOXEL_EMISSIVE:undefined);
  }
}
