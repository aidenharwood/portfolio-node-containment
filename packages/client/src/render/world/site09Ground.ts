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

// Keep distinct metal finishes even with post-processing and point lights off.
// Each wing has its own edge lighting and wayfinding stripe.
function wing(x:number,z:number): { deck:number; accent:number; cx:number; cz:number } | undefined {
  if(z>=60) return x>=52
    ? {deck:0x39283f,accent:0xff306d,cx:74,cz:76}
    : {deck:0x584337,accent:0xff9127,cx:30,cz:71};
  if(z>=37) {
    if(x>=87) return {deck:0x224859,accent:0x2cade9,cx:98,cz:49};
    if(x>=56) return {deck:0x79919f,accent:0x39ecff,cx:71,cz:48};
  }
  if(x>=87) return {deck:0x255052,accent:0x36f4a1,cx:98,cz:16};
  if(x>=59) return {deck:0x3b354f,accent:0xb875ff,cx:73,cz:19};
  if(z<13) return {deck:0x483948,accent:0xff568a,cx:29,cz:7};
  return undefined;
}

function wingPanel(x:number,z:number,kind:TileKindId,zone:NonNullable<ReturnType<typeof wing>>):number {
  const u=x%R, v=z%R;
  const dx=Math.abs(x+0.5-(zone.cx+0.5)*R), dz=Math.abs(z+0.5-(zone.cz+0.5)*R);
  const radial=Math.hypot(dx,dz);
  // Painted circles isolate major equipment. Segment them at each eighth turn.
  if(zone.cz!==7 && Math.abs(radial-42)<2 && Math.floor((Math.atan2(dz,dx)+0.03)*16)%4!==0) return zone.accent;
  if(kind==='hazard') return (x+z)%8<4 ? warning : ink;
  if(kind==='grate'){
    if(u===0 || v===0) return edge;
    if(u===1 && v<6) return zone.accent;
    return (x+z)%3===0 ? 0x37425d : ink;
  }
  if((Math.abs(dx-16)<1 || Math.abs(dz-16)<1) && (x+z)%16<11) return zone.accent;
  if(u===0 || v===0) return ink;
  if(u===1 || v===1) return edge;
  if((u===2 || u===7) && (v===2 || v===7)) return ironBolt;
  if(zone.cz===16 && (u+v)%7===1) return 0x326964;
  if(zone.cz===48 && (u===6 || v===6)) return 0x98b4bd;
  return zone.deck;
}

const ironBolt=0x212937;

export function paintSite09(c:VoxelCanvas,kind:TileKindId,tx:number,ty:number):void {
  const wear=noise3(tx,ty,0,83);
  const zone=wing(tx,ty);
  for(let x=tx*R;x<(tx+1)*R;x++) for(let z=ty*R;z<(ty+1)*R;z++) {
    c.set(x,0,z,ink);
    if (kind==='water') continue;
    if (kind==='wall') {
      const f=x%8===0 || z%8===0;
      for(let y=1;y<=17;y++) {
        const lamp=y===14 && x%16<11 && z%16<11;
        const col=lamp ? zone?.accent ?? ice : y===6 || y===7 ? zone?.accent ?? 0xab2849 : y<5 || y===15 || f ? ink : y===17 ? edge : 0x41536a;
        c.set(x,y,z,col,lamp?VOXEL_EMISSIVE:undefined);
      }
      continue;
    }
    const color=zone ? wingPanel(x,z,kind,zone) : deck(kind,x,z);
    const lit=color===ice || color===scarlet || (color===zone?.accent && (x+z)%16<4);
    c.set(x,1,z,lit ? color : jitter(jitter(color,0.026,wear),0.018,noise3(x,z,1)),lit?VOXEL_EMISSIVE:undefined);
  }
}
