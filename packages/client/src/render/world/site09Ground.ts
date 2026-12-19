import type { TileKindId } from '@containment/shared';
import type { VoxelCanvas } from '../voxel/denseVolume.ts';
import { jitter, noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import { TILE_RESOLUTION as R } from './worldScale.ts';
import { textCells } from '../models/glyphs.ts';

const ink=0x111626, edge=0x637389, warning=0xffad29, ice=0x6ff9ff, scarlet=0xff2444, bone=0xd3dde4;
const stencil = new Set(textCells('09').map(({x,y})=>x+8*(4-y)));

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

function deck(kind:TileKindId,x:number,z:number):number {
  const u=x%8, v=z%8;
  const dx=x+0.5-32.5*R,dz=z+0.5-24.5*R;
  const stripe=(x+z)%8<4;
  if (z>37*R) {
    const left=dx<0, upper=z<46.5*R;
    const mark=left ? upper ? 0xff631e : 0xc062ff : upper ? 0x388fff : 0xffc937;
    const a=Math.abs(x+0.5-(left?23.5:40.5)*R);
    const b=Math.abs(z+0.5-(upper?43.5:50.5)*R);
    const d=Math.max(a,b*1.38,(a+b)*0.7);
    if (d<34 && d>30) return stripe ? mark : ink;
    if (d<=30 && d>=29) return mark;
    if (d<29 && ((a<5 && b<1) || (a<1 && b<5))) return bone;
    if (kind==='hazard') return u===0 || v===0 ? ink : stripe ? mark : 0x252637;
  }
  if (kind==='grate') {
    const cross = z<30*R;
    const d=Math.abs(cross ? dz : dx);
    if (d>17) return stripe ? warning : ink;
    if (d>15 && d<16 && (cross?x:z)%16<11) return ice;
    if (d<6 && (Math.floor(d)+(cross?x:32-z)+512)%16<2) return bone;
    return v===0 || u===0 ? edge : (x%2===0 || z%4===0) ? 0x343e53 : ink;
  }
  const r=Math.hypot(dx,dz);
  if (r<35) return seal(dx,dz,r);
  if (Math.abs(dx)<23 && dz<-33 && dz>-39) return stripe ? warning : ink;
  if (Math.abs(dx)<26 && dz<-39 && dz>-41) return scarlet;
  if ((Math.abs(dx)===41.5 && v<6) || (Math.abs(dz)===15.5 && u<6)) return ice;
  if (u===0 || v===0) return ink;
  if (u===1 || v===1) return 0x46556b;
  if ((u===2 || u===7) && (v===2 || v===7)) return 0x252c3e;
  return kind==='concrete' ? 0x495367 : 0x5c6e80;
}

export function paintSite09(c:VoxelCanvas,kind:TileKindId,tx:number,ty:number):void {
  const wear=noise3(tx,ty,0,83);
  for(let x=tx*R;x<(tx+1)*R;x++) for(let z=ty*R;z<(ty+1)*R;z++) {
    c.set(x,0,z,ink);
    if (kind==='water') continue;
    if (kind==='wall') {
      const f=x%8===0 || z%8===0;
      for(let y=1;y<=17;y++) {
        const lamp=y===14 && x%16<11 && z%16<11;
        const col=lamp ? ice : y===6 || y===7 ? 0xab2849 : y<5 || y===15 || f ? ink : y===17 ? edge : 0x41536a;
        c.set(x,y,z,col,lamp?VOXEL_EMISSIVE:undefined);
      }
      continue;
    }
    const color=deck(kind,x,z);
    const lit=color===ice || color===scarlet;
    c.set(x,1,z,lit ? color : jitter(jitter(color,0.026,wear),0.018,noise3(x,z,1)),lit?VOXEL_EMISSIVE:undefined);
  }
}
