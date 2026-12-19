import type { ItemIconShape } from '@containment/shared';
import { VOXEL_EMISSIVE as glow } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';

const steel = 0x8399b9, armour = 0x394764, rubber = 0x121c32, red = 0xff274f, lens = 0x46e7ff;

// Build tools in the grip frame, then project the same voxel parts into the inventory.
export function siteTool(shape: ItemIconShape, h: number): VoxelModel | null {
  const m = new VoxelModel();
  switch (shape) {
    case 'baton':
      m.fill(h,12,0,h,12,11,rubber).fill(h-1,11,4,h+1,13,4,steel);
      for(const y of [11,13]) m.fill(h,y,5,h,y,11,armour).fill(h,y,7,h,y,10,lens,glow);
      m.fill(h,11,12,h,13,12,steel).set(h,12,12,lens,glow);
      return m;
    case 'pistol':
      m.fill(h,10,1,h,13,2,rubber).fill(h-1,12,0,h+1,14,6,armour);
      m.fill(h,13,7,h,13,9,steel).fill(h,15,1,h,15,3,rubber).set(h,15,2,red,glow);
      for (const z of [2,4,6]) for (const x of [h-1,h+1]) m.set(x,13,z,lens,glow);
      m.fill(h-1,12,8,h+1,14,8,rubber).set(h,13,9,lens,glow);
      return m;
    case 'focus':
      m.fill(h,12,0,h,12,4,rubber).fill(h-3,12,4,h+3,12,5,armour);
      for(const s of [-1,1]) {
        m.fill(h+s*3,12,5,h+s*3,12,11,steel).fill(h+s*2,12,10,h+s*2,12,12,armour);
        m.fill(h+s*3,13,6,h+s*3,13,9,0xc72bff,glow);
      }
      m.fill(h-1,11,7,h+1,13,9,0x941952).fill(h,13,7,h,13,9,red,glow);
      return m;
    default: return null;
  }
}
export function siteIcon(shape: ItemIconShape): VoxelModel | null {
  const tool = siteTool(shape,0);
  const m = new VoxelModel();
  if (tool) {
    for (const {x,y,z,color,kind} of tool.cells()) {
      if (shape==='pistol') m.set(z-4,y-10,x,color,kind);
      else if (shape==='focus') m.set(x,z,y-12,color,kind);
      else m.fill(z-5,z+y-12,0,z-5,z+y-11,1,color,kind);
    }
    return m;
  }
  if (shape==='plate') return siteVest(m,5,0);
  if (shape==='gloves') {
    for(const x of [-4,3]) m.fill(x-2,0,-1,x+2,6,1,armour).fill(x-2,3,-2,x+2,4,2,steel)
      .fill(x-1,5,2,x+1,6,2,rubber).set(x,6,3,lens,glow);
    return m;
  }
  return null;
}

export function siteVest(m:VoxelModel, half:number, base:number):VoxelModel {
  for(let y=0;y<=10;y++) {
    const w=y<5?half-1:half;
    m.fill(-w,y+base,3,w,y+base,3,y%3===0?rubber:armour);
    for(const s of [-1,1]) m.fill(s*(w-1),y+base,4,s*w,y+base,4,y<4?rubber:steel);
  }
  m.fill(-half,base+9,-3,half,base+10,3,rubber).fill(-half+1,base+9,4,half-1,base+10,4,armour);
  m.fill(-2,base+4,4,2,base+8,4,rubber).fill(-2,base+7,5,2,base+7,5,lens,glow);
  m.fill(-half,base+1,4,half,base+1,4,rubber).fill(-1,base,5,1,base+1,5,steel);
  for(const s of [-1,1]) m.fill(2*s,base+2,5,3*s,base+4,5,armour).set(s*3,base+4,6,red,glow);
  return m;
}
