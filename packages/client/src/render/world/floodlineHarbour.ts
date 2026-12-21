import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import type { TileLayout } from '@containment/shared';
import { OPEN_WATER_REACH, STILLWATER_WATER } from './liquidSurface.ts';

type Block = [x:number, y:number, z:number, width:number, height:number, depth:number, color:number];
const water = STILLWATER_WATER.level;
const ink = 0x101529, hull = 0x233753, amber = 0xffad47, red = 0xff3958, ice = 0x73f9fd;
const lanes = [ice, amber, 0xff508f, 0x69f0c9];
const laneOffset = 7;

// Render only. Coordinates outside the level never acquire tiles, pick proxies
// or travel targets. The far bank sits beyond the longest camera orbit.
function bank(length:number, side:number): Block[] {
  const blocks: Block[] = [];
  const accent = lanes[side]!;
  for(let x=4;x<length;x+=12) {
    // Low, paired harbour markers. Leave the channel between them clear.
    for(const z of [3,11]) {
      const light = z===3 ? accent : red;
      blocks.push([x,0,z,0.8,0.6,0.8,ink], [x,0.63,z,0.36,1,0.36,hull],
        [x,1.1,z,0.39,0.22,0.39,light], [x,1.27,z,0.48,0.12,0.48,ink]);
    }
  }
  // Blocks recede in two layers. Avoid a regular grid of lit windows by
  // skipping whole floors, as if substations are running on shifts.
  for(let row=0;row<2;row++) {
    const z = row ? 58 : 39;
    blocks.push([length/2,0.3,z,length+92,2,11,ink]);
    if (!row) {
      // A maintenance walk and running lights tie the towers to the quay.
      blocks.push([length/2,1.5,z-5.4,length+92,0.35,1.1,hull]);
      for(let x=-36;x<length+40;x+=8) {
        blocks.push([x,1,z-6,0.8,2.4,0.9,ink], [x,2.25,z-6,0.46,0.18,0.52,amber]);
      }
    }
    for(let x=-40,i=0;x<length+44;x+=10,i++) {
      const n = (i*73+side*13+row*17)%31;
      const h = row ? 17+n%14 : 4+n%12;
      const lit = n%3===0 ? 0xd7996e : 0x6a9cb5;
      const body = row ? 0x1d2240 : n%2===0 ? 0x141d30 : 0x25324c;
      const depth = z+n%4;
      const front = depth-4.6;
      const width = 7+n%3;
      blocks.push([x,h/2,depth,width,h,9,body], [x,h+1,depth,width-2,2,6,body],
        [x-2,h+3,depth,0.2,3,0.2,ink],[x-2,h+4.6,depth,0.28,0.22,0.28,red]);
      if (row) {
        for(let j=4;j<h;j+=4) blocks.push([x,j,front,5,0.24,0.3,lit]);
        continue;
      }
      blocks.push([x+3,h/2,front,0.65,h,0.7,hull], [x,2.8,front,4.5,2.6,0.4,ink],
        [x,4.15,front-0.4,5.3,0.35,1.25,ink], [x,4.2,front-1,3.8,0.18,0.2,accent]);
      if (n%3===0) blocks.push([x+3,h*0.65,front-0.4,0.22,h*0.55,0.2,accent]);
      for(let j=0;j*1.6+5<h;j++) {
        const y=5+j*1.6;
        blocks.push([x-0.5,y,front,5.8,0.86,0.35,ink]);
        for(let k=0;k<4;k++) {
          if((j*7+k*3+n)%5<2) continue;
          blocks.push([x-2.6+k*1.4,y,front-0.2,0.85,0.47,0.2,(k+n)%4 ? lit : 0xc77388]);
        }
      }
    }
  }
  return blocks;
}

function launch(accent:number): Block[] {
  const parts: Block[] = [
    [0,0,0,4.6,0.6,1.65,ink], [0,0.34,0,4.8,0.18,1.8,accent],
    [2.45,0.22,0,0.55,0.26,1.1,hull], [2.8,0.22,0,0.25,0.18,0.55,ink],
    [0.7,0.75,0,1.65,0.8,1.5,hull], [0.7,1.05,0,1.7,0.38,1.55,ice],
    [0.7,1.34,0,1.9,0.24,1.72,ink], [0.3,1.7,0,0.11,0.75,0.11,ink],
    [0.3,2.13,0,0.18,0.18,0.18,red], [1.82,0.56,0,0.3,0.25,0.55,amber],
  ];
  for(const side of [-1,1]) {
    parts.push([-1.2,0.74,side*0.38,1.65,0.64,0.68,side<0?0x963758:0xb16c37],
      [-1.2,1.06,side*0.38,0.2,0.06,0.69,ink],[0.8,1.06,side*0.8,0.12,0.4,0.08,ink]);
    for(let i=0;i<6;i++) parts.push([-1.9-i*0.67,0.04,side*(0.93+i*0.14),0.55,0.035,0.24-i*0.035,0x488399]);
  }
  return parts;
}

export class FloodlineHarbour {
  readonly root = new Group();
  private readonly geometry = new BoxGeometry();
  private readonly material = new MeshBasicMaterial({toneMapped:false});
  private readonly boats: InstancedMesh[] = [];
  private readonly width: number;
  private readonly height: number;

  constructor(layout: TileLayout) {
    this.width = layout.width;
    this.height = layout.height;
    const {width:w,height:h} = this;
    this.root.name = 'Floodline harbour';
    // Continue the dark canal bed beneath the translucent ripples. Without
    // it the bright sky shows through at the last playable tile.
    const apron = OPEN_WATER_REACH*2;
    this.batch([[(w-1)/2,water-0.16,(h-1)/2,w+apron,0.12,h+apron,0x10182a]]);
    const corners = [[0,h],[w,h],[w,0],[0,0]] as const;
    for(const [side,[x,z]] of corners.entries()) {
      const skyline = this.batch(bank(side%2 ? h : w,side));
      skyline.position.set(x-0.5,water,z-0.5);
      skyline.rotation.y = side*Math.PI/2;
      const boat = this.batch(launch(lanes[side]!));
      boat.name = 'Harbour launch';
      this.boats.push(boat);
    }
    this.update(0);
  }

  private batch(blocks:Block[]):InstancedMesh {
    const mesh = new InstancedMesh(this.geometry,this.material,blocks.length);
    const matrix = new Matrix4();
    const tint = new Color();
    for(const [index,[x,y,z,w,h,d,color]] of blocks.entries()) {
      mesh.setMatrixAt(index,matrix.makeScale(w,h,d).setPosition(x,y,z));
      mesh.setColorAt(index,tint.setHex(color));
    }
    mesh.raycast = () => {};
    this.root.add(mesh);
    return mesh;
  }

  update(time:number):void {
    // Constant speed along straights and quarter-circle turns. The boats
    // are phase shifted along one circuit so they never cross or pop in.
    const r = laneOffset;
    const arc = r*Math.PI/2;
    const lap = 2*(this.width+this.height)+4*arc;
    for(const [i,boat] of this.boats.entries()) {
      let distance = (time*2.7 + i*lap/this.boats.length) % lap;
      let x=0, z=this.height+r, theta=0;
      for(let side=0;side<4;side++) {
        const length = side%2 ? this.height : this.width;
        const straight = Math.min(distance,length);
        x += Math.cos(theta)*straight;
        z -= Math.sin(theta)*straight;
        distance -= straight;
        if(distance<=0) break;
        const turn = Math.min(distance,arc)/r;
        x += r*(Math.sin(theta+turn)-Math.sin(theta));
        z += r*(Math.cos(theta+turn)-Math.cos(theta));
        theta += turn;
        distance -= turn*r;
        if(distance<=0) break;
      }
      boat.position.set(x-0.5, water+0.02*Math.sin(time*2+i), z-0.5);
      boat.rotation.y=theta;
    }
  }

  dispose():void {
    this.root.removeFromParent();
    for(const batch of this.root.children) if(batch instanceof InstancedMesh) batch.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
