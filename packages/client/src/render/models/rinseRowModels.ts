import { VoxelModel } from '../voxel/voxelModel.ts';
import { VOXEL_EMISSIVE as lit } from '../voxel/voxelKinds.ts';
import { MODEL_VOXEL_SIZE as unit } from '../world/worldScale.ts';
import { amber, black, cold, crimson, cyan, done, hazard, hot, iron, rubber, sign, steel, white } from './siteParts.ts';

const enamel = 0x168480, lime = 0x57ff91, navy = 0x16456d, rose = 0xff2a94;

// Recess the seals into the facade. The contents of the big drum rotate
// independently of the porthole, centred on its axle.
function port(m: VoxelModel, cx: number, cy: number, radius: number) {
  for (let y=-radius; y<=radius; y++) for (let x=-radius; x<=radius; x++) {
    const d = Math.round(Math.hypot(x,y));
    if (d>radius) continue;
    const edge = radius-d;
    const color = edge===0 ? black : edge===1 ? steel : edge===2 ? cyan : edge===3 ? rubber : navy;
    m.fill(cx+x,cy+y,17,cx+x,cy+y,edge<4 ? 21 : 18,color,edge===2 ? lit : undefined);
  }
}

function coinWash() {
  const m = new VoxelModel();
  m.fill(-38,0,-21,37,4,19,rubber).fill(-37,5,-20,36,34,16,enamel);
  m.fill(-34,5,17,34,33,17,white).fill(-35,5,17,-34,33,18,crimson);
  m.fill(-37,33,-21,37,36,21,iron).fill(-39,34,17,38,36,22,rose,lit);
  m.fill(-36,3,20,35,4,20,hazard);
  port(m,-19,19,13);
  port(m,7,19,10);
  // Payment reader and the smaller dryer's lint screen.
  m.fill(21,8,17,32,31,20,rubber).fill(23,23,21,30,29,21,cyan,lit);
  m.fill(24,19,21,29,20,21,hot,lit);
  for (let y=10;y<18;y+=2) m.fill(23,y,21,30,y,21,steel);
  m.fill(1,14,19,10,16,19,crimson).fill(4,17,19,8,19,19,amber);
  for (const x of [-33,31]) {
    m.fill(x,36,-15,x+3,47,-12,steel).fill(x,44,-14,x+3,47,7,steel);
    for (const y of [10,28]) m.fill(x-2,y,-21,x+3,y+1,-21,cyan,lit);
  }
  m.fill(-26,37,4,25,56,10,black).fill(-24,38,11,23,38,11,rose,lit);
  sign(m,'WASH',0,40,11,cold,3);
  const load = new VoxelModel();
  load.fill(-7,-3,0,-3,3,1,rose).fill(-6,-6,0,4,-3,1,crimson);
  load.fill(-4,-5,2,3,-4,2,hot,lit).fill(3,-4,0,6,-1,1,amber);
  load.fill(1,4,0,5,6,1,cold,lit).fill(-2,6,0,-1,7,1,white);
  return done(m,57,{model:load,animate(part,t) {
    part.position.set(-19*unit,19*unit,19*unit);
    part.rotation.z = 5*Math.sin(t*0.7);
  }});
}

function patchBooth() {
  const m = new VoxelModel();
  m.fill(-22,0,-13,21,4,13,iron).fill(-21,4,-12,20,12,12,enamel);
  m.fill(-22,11,-13,21,13,13,white).fill(-19,6,13,2,9,13,rubber);
  m.fill(-17,7,14,0,7,14,lime,lit).fill(12,6,13,18,10,13,lime,lit);
  m.fill(-21,13,-12,20,28,-9,navy);
  for (const x of [-21,18]) m.fill(x,13,-10,x+2,28,12,steel);
  m.fill(-22,28,-14,21,31,14,enamel).fill(-22,29,15,21,30,15,lime,lit);
  m.fill(-22,32,8,21,45,14,black);
  sign(m,'PATCH',0,34,15,lime,2);
  // Thread spools and a motorised needle above a folded sleeve.
  for (const [i,color] of [amber,rose,cyan].entries()) {
    const x=4+i*5;
    m.fill(x,14,2,x+3,25,7,rubber).fill(x,16,1,x+3,23,8,color);
  }
  m.fill(-17,14,1,-2,15,11,crimson).fill(-9,16,2,-7,16,11,white);
  m.fill(-15,25,1,-4,27,9,iron);
  const foot = new VoxelModel().fill(-10,17,4,-9,24,5,steel).fill(-12,17,4,-7,17,7,cyan,lit);
  return done(m,46,{model:foot,animate(part,t) { part.position.y=unit*3*Math.abs(Math.sin(t*4)); }});
}

function dryingRack() {
  const m=new VoxelModel();
  for(const x of [-30,29]) {
    m.fill(x-1,0,-2,x+1,27,2,iron).fill(x-2,0,-3,x+2,3,3,steel);
    m.fill(x-1,25,-2,x+1,26,2,amber,lit);
  }
  m.fill(-30,22,0,29,22,1,rubber);
  const clothes=new VoxelModel();
  for(const [i,color] of [white,rose,navy,white].entries()) {
    const x=i*14-21;
    clothes.fill(x-3,-14,0,x+3,-2,0,color).fill(x-5,-6,0,x+5,-3,0,color);
    clothes.fill(x-3,-11,1,x+3,-10,1,i%2 ? cold : enamel);
    clothes.fill(x-1,-2,0,x,-1,0,steel).fill(x-2,-1,0,x+1,0,0,rubber);
    clothes.fill(x+2,-5,1,x+3,-4,1,amber);
  }
  return done(m,28,{model:clothes,animate(part,t,seed) {
    part.position.y=22*unit;
    part.rotation.x=0.2*Math.sin(2*t+seed);
  }});
}

function callBox() {
  const m=new VoxelModel();
  m.fill(-6,0,-5,5,3,5,iron).fill(-2,4,-2,1,31,2,steel);
  m.fill(-6,12,-4,5,23,5,amber).fill(-4,14,6,3,21,6,rubber);
  m.fill(-2,15,7,1,17,7,hot,lit).fill(-3,20,7,2,20,7,cold,lit);
  for(let r=3;r<=7;r++) {
    const z=2*r-8;
    m.fill(-r,33-r,z,r,33+r,z+1,amber).fill(1-r,34-r,z+1,r-1,32+r,z+1,black);
  }
  for(let y=29;y<=37;y+=2) m.fill(-5,y,7,5,y,7,y===33?amber:steel,y===33?lit:undefined);
  return done(m,41);
}

function lintTrap() {
  const m=new VoxelModel().fill(-7,0,-6,6,8,6,enamel).fill(-7,8,-6,6,9,6,iron);
  for(let x=-6;x<=5;x+=3) m.fill(x,10,-5,x,10,5,steel);
  m.fill(-5,3,7,4,5,7,hazard);
  const sock=new VoxelModel().fill(-2,10,-2,0,16,0,white).fill(-1,15,-2,3,17,0,rose);
  return done(m,19,{model:sock,animate(part,t,_,used) {
    part.visible=!used;
    part.position.y=unit*Math.sin(t*4);
  }});
}

export const RINSE_ROW_BUILDERS = { coinWash, patchBooth, dryingRack, callBox, lintTrap };
