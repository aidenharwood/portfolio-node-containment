import type { VoxelCanvas } from '../voxel/denseVolume.ts';
import { VOXEL_EMISSIVE } from '../voxel/voxelKinds.ts';
import { jitter, noise3 } from '../voxel/palette.ts';
import { TILE_RESOLUTION as R } from './worldScale.ts';

// District kerbs double as night-time wayfinding strips. Keep the centre
// lines broken across junctions and paint zebra crossings before each one.
export function paintCalderStreet(c:VoxelCanvas, tx:number, ty:number, road:boolean) {
  const ink=0x0c1224, paint=0xe2ddc7, yellow=0xf3ad3c;
  const east=tx>=80, south=ty>=80;
  const accent=south?(east?0xff8538:0xff49a2):(east?0x4effc4:0x32cdff);
  const deck=south?(east?0x51404a:0x383448):(east?0x475664:0x343e5a);
  const offset=(tile:number)=>[21,40,60].map(v=>tile%80-v).reduce((a,b)=>Math.abs(a)<Math.abs(b)?a:b);
  const dx=offset(tx), dy=offset(ty);
  const junction=Math.abs(dx)<=2 && Math.abs(dy)<=2;
  const vertical=Math.abs(dx)<Math.abs(dy);
  const wear=noise3(tx,ty,0,344);
  for (let u=0;u<R;u++) for(let v=0;v<R;v++) {
    const x=tx*R+u,z=ty*R+v;
    const a=vertical?dx:dy, b=vertical?dy:dx;
    const across=a*R+(vertical?u:v)-3.5, along=vertical?z:x;
    const d=Math.abs(across);
    let colour:number;
    if (road) {
      colour=0x20243a;
      if (!junction) {
        if (d===18.5) colour=yellow;
        else if (Math.abs(b)===3 && d<16 && (d%4)<2.5 && along%8>0 && along%8<7) colour=paint;
        else if (d===0.5 && along%20<11) colour=paint;
        else if (d>6 && d<10 && noise3(x,z,0,98)>0.3) colour=0x292c45;
      }
    } else {
      colour=u===0 || v===0?ink:u===1 || v===1?0x606987:deck;
      if (d===21.5 && along%16>2) colour=accent;
      if (d===20.5 || d===22.5) colour=ink;
      if (wear>0.77 && (u===3 || u===5) && v>1 && v<6) colour=ink;
    }
    c.set(x,0,z,ink);
    c.set(x,1,z,colour===accent?colour:jitter(jitter(colour,0.045,wear),0.023,noise3(x,z,2)),colour===accent?VOXEL_EMISSIVE:undefined);
  }
}
