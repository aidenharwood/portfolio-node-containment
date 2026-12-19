import type { ItemIconShape } from '@containment/shared';
import { VOXEL_EMISSIVE as glow } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';

const copper = 0x994527, brass = 0xffbe50, enamel = 0x18847c, ink = 0x152b38, ember = 0xfb5732, lens = 0x73f5e3;

// Model in the grip frame so the same object can be turned on its side for
// the inventory. The muzzle remains on the rig's forward (+Z) axis.
export function watchTool(shape: ItemIconShape, h: number): VoxelModel | null {
  const m = new VoxelModel();
  switch (shape) {
    case 'baton':
      m.fill(h,12,0,h,12,10,brass).fill(h,12,0,h,12,3,enamel);
      m.fill(h,11,4,h,13,4,copper).fill(h,9,9,h,12,10,enamel);
      m.fill(h,9,7,h,9,9,brass).set(h,10,7,lens,glow).set(h,13,10,lens,glow);
      return m;
    case 'pistol':
      m.fill(h,10,1,h,13,1,enamel).fill(h,13,0,h,13,8,ink);
      for (const z of [2,4,6]) {
        m.fill(h-1,12,z,h+1,14,z,z===2 ? enamel : brass);
        m.set(h-1,13,z,copper).set(h+1,13,z,copper);
      }
      m.fill(h,14,0,h,14,2,ember).set(h,13,8,lens,glow);
      return m;
    case 'focus':
      m.fill(h,12,0,h,12,5,enamel).fill(h-1,12,3,h+1,12,3,brass);
      for (let x=-4;x<=4;x++) for (let z=-4;z<=4;z++) {
        const r = Math.hypot(x,z);
        if (r < 4.5) m.set(h+x,12,8+z, r>3 ? brass : r>2 ? ink : lens, r<=2 ? glow : undefined);
      }
      for (const x of [-3,3]) m.set(h+x,13,8,ember);
      return m;
    default: return null;
  }
}

export function watchIcon(shape: ItemIconShape): VoxelModel | null {
  const tool = watchTool(shape,0);
  const m = new VoxelModel();
  if (tool) {
    for (const {x,y,z,color,kind} of tool.cells()) {
      if (shape==='pistol') m.set(z-4,y-10,x,color,kind);
      else if (shape==='focus') m.set(x,z,y-12,color,kind);
      else m.fill(z-5,z+y-12,0,z-5,z+y-11,1,color,kind);
    }
    return m;
  }
  if (shape==='plate') return watchVest(m,5,0);
  if (shape==='gloves') {
    for(const x of [-4,3]) m.fill(x-2,0,-1,x+2,6,1,enamel).fill(x-2,3,-2,x+2,4,2,brass)
      .fill(x-1,5,2,x+1,6,2,ember).set(x,6,3,lens,glow);
    return m;
  }
  return null;
}

export function watchVest(m: VoxelModel, half: number, base: number): VoxelModel {
  for (let y=0;y<10;y++) {
    const w = y<4 ? half-1 : half;
    m.fill(-w,y+base,3,w,y+base,3,(x) => (y+Math.abs(x)%2)%3 === 0 ? 0x0e5154 : enamel);
    for(const s of [-1,1]) m.set(s*w,y+base,4,brass);
  }
  m.fill(-half,base+9,-3,half,base+10,3,ember).fill(-half+1,base+10,-2,half-1,base+10,2,ink);
  m.fill(-2,base+4,4,2,base+7,4,brass).fill(-1,base+5,5,1,base+6,5,lens,glow);
  m.fill(-half,base+1,4,half,base+1,4,ink).fill(-1,base,5,1,base+1,5,brass);
  return m;
}
