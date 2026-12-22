import { VOXEL_EMISSIVE as lit } from '../voxel/voxelKinds.ts';
import type { VoxelModel } from '../voxel/voxelModel.ts';
import type { AnimatedPart, ObjectModelParts } from './objectModels.ts';
import { textCells, textWidth } from '../../lowpoly/glyphs.ts';

export const black=0x090d1b, rubber=0x151b2c, iron=0x31394c, steel=0x66758a, white=0xb9c6d4;
export const crimson=0x98203d, red=0xff1539, hot=0xff4278, violet=0xc346ff;
export const cyan=0x24eeff, cold=0xbaffff, acid=0x5affbc, amber=0xffb32c;
export const done=(base:VoxelModel,heightVoxels:number,...animated:AnimatedPart[]):ObjectModelParts=>({base,heightVoxels,animated});

export function sign(m:VoxelModel,text:string,x:number,y:number,z:number,color:number,scale=1) {
  const left=x-Math.floor(textWidth(text)*scale/2);
  for(const cell of textCells(text)) {
    const u=left+cell.x*scale,v=y+cell.y*scale;
    m.fill(u,v,z,u+scale-1,v+scale-1,z,color,lit);
  }
}
export const hazard=(x:number,y:number)=>((x+y+128)%8<4 ? 0xffad17 : black);

export function collar(m:VoxelModel,r:number,y:number,h:number,color:number,emissive=false) {
  for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++) {
    const d=Math.max(Math.abs(x),Math.abs(z),(Math.abs(x)+Math.abs(z))*0.70);
    if (d<=r && d>r-3) m.fill(x,y,z,x,y+h-1,z,color,emissive ? lit : undefined);
  }
}
