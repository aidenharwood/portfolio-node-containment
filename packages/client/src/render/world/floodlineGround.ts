import { SPILL_WIDTH, type TileKindId } from '@containment/shared';
import type { VoxelCanvas } from '../voxel/denseVolume.ts';
import { jitter, noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import { TILE_RESOLUTION as R } from './worldScale.ts';

const ink=0x10182a, curb=0x6c8096, ice=0x50e9ff, lane=0xe5b34a, paint=0xb0bfd2;
const crossings = new Set([22,28,57,62,68,74,84,89]);

// Lane coordinates are district-wide so the dashes, crossings and seams
// in the asphalt stay continuous across chunk boundaries.
function road(x:number,z:number,tx:number,tz:number) {
  const horizontal = (tz>=43 && tz<=(tx<46?45:46)) || (tz>=(tx<46?21:20) && tz<=23) || (tz>=56 && tz<=59 && tx<46);
  const along=horizontal?x:z;
  const laneStart=horizontal ? tz>=56?56:tz>=43?43:tx<46?21:20 :
    tx>=85?85:tx>=69?69:tx>=58?58:tx>=23?23:9;
  const across=(horizontal?z:x)-laneStart*R;
  const width=horizontal?(tx<46 && laneStart!==56?3:4):laneStart===23 || laneStart===69?5:4;
  const edge=Math.min(across,width*R-across-1);
  const cross=horizontal ? crossings.has(tx) : [24,42,46,55,60].includes(tz);
  if(cross && edge>2 && across%5<3 && along%R>0) return paint;
  if(edge===0) return ink;
  if(edge===1) return along%16<3 ? ice : curb;
  if(edge===3 || edge===4) return lane;
  if(edge===width*R/2-1 && along%22<11 && !cross) return paint;
  const wet=noise3(Math.floor(x/5),Math.floor(z/2),2);
  return wet>0.9 ? (tx<23?0x56304e:0x293659) : wet>0.7 ? 0x242944 : 0x1c2136;
}

function surface(kind:TileKindId,x:number,z:number,tx:number,tz:number) {
  const u=x%R,v=z%R;
  if(kind==='asphalt') return road(x,z,tx,tz);
  if(kind==='hazard') return (x+z)%10<5 ? 0xffa323 : ink;
  if(kind==='grate') {
    if(u===0 || v===0) return curb;
    if((tz===20 || tz===46) && v===3 && u<6) return ice;
    return u%2 ? 0x344365 : ink;
  }
  if(kind==='plating') {
    if(!u || !v) return ink;
    if((u===1 || u===7) && (v===1 || v===7)) return curb;
    return (tx+tz)%3 ? 0x34425a : 0x384966;
  }
  // Canal revetments, maintenance hatches and inspection paint.
  if((tx===45 || tx===54) && u>1 && u<6) return v===0?ink:v<4?ice:curb;
  if(tx%7===2 && tz%4===0) {
    if(!v || !u || v===7 || u===7) return curb;
    return v%2?ink:0x394159;
  }
  if(kind==='rust') return u===0 || v===0 ? 0x302439 : (x+z)%17===0?0x90534e:0x624053;
  const joint=(x+8*Math.floor(z/8))%16;
  if(joint===0 || v===0) return 0x212438;
  if(joint===1 || v===1) return 0x545778;
  return kind==='concrete' ? 0x43526c : (tx+tz)%4===0?0x3f4360:0x434966;
}

// Reclaimed bus lanes with green cat's eyes on the short crossing and
// violet paint on the long road to the clinic. The channel is a hard seam.
const mint=0x47efa2, lilac=0xcd78ff;
function spill(kind:TileKindId,x:number,z:number,tx:number,tz:number) {
  const u=x%R, v=z%R;
  if(kind==='asphalt') {
    const horizontal=(tz>=21 && tz<=23) || (tz>=43 && tz<=45) || tz>=56;
    const start=horizontal ? (tz>=56?56:tz>=43?43:21) : (tx>=45?45:tx>=30?30:16);
    const along=horizontal?x:z, across=(horizontal?z:x)-start*R;
    const edge=Math.min(across,3*R-across-1);
    if(edge===0) return ink;
    if(edge<3 && along%24<17) return (along%24<3 && horizontal) ? (tz<30?lilac:mint) : 0xca8862;
    if(edge===11 && along%14<6) return 0xe3bf8d;
    return noise3(Math.floor(x/4),Math.floor(z/3),3)>0.78 ? 0x50344a : 0x29243b;
  }
  if(kind==='concrete' || kind==='paving') {
    if(u===0 || v===0) return 0x281f30;
    if(tx%4===1 && tz%3===2) return v%2 && u>1 && u<7 ? ink : 0x704755;
    if((u+2*v)%23===2) return 0x82605f;
    return kind==='paving' ? 0x52425e : (tx+tz)%3 ? 0x62414b : 0x564058;
  }
  if(kind==='grate' && tx>=54 && v===3 && u<6) return tz<30?lilac:mint;
  return surface(kind,x,z,tx,tz);
}

export function paintFloodline(c:VoxelCanvas,kind:TileKindId,tx:number,tz:number) {
  const wear=noise3(tx,tz,0,37);
  for(let x=tx*R;x<(tx+1)*R;x++) for(let z=tz*R;z<(tz+1)*R;z++) {
    c.set(x,0,z,ink);
    if(kind==='water') continue;
    const color=tx<SPILL_WIDTH ? spill(kind,x,z,tx,tz) : surface(kind,x-SPILL_WIDTH*R,z,tx-SPILL_WIDTH,tz);
    if(color===ice || color===mint || color===lilac) c.set(x,1,z,color,VOXEL_EMISSIVE);
    else c.set(x,1,z,jitter(jitter(color,0.025,wear),0.02,noise3(x,z,1)));
  }
}
