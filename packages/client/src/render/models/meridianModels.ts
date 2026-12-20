import { VoxelModel } from '../voxel/voxelModel.ts';
import { VOXEL_EMISSIVE as lit } from '../voxel/voxelKinds.ts';
import { MODEL_VOXEL_SIZE } from '../world/worldScale.ts';
import { black, rubber, iron, steel, crimson, red, cyan, cold, acid, amber, done, sign, hazard, collar } from './siteParts.ts';

const oak=0x552e26, plank=0xa05e38, trim=0xf9d891, lime=0xf4cb97, brass=0xffad21;
const slate=0x365570, copper=0xbb442d, jade=0x16847b;
const stone=(x:number,y:number,z:number) => (x+z+Math.floor(y/3)*5+256)%9===0 || y%4===0 ? 0x524657 : 0x96868a;

// Stepped terracotta tiles with a timber fascia and a little copper ridge.
function roof(m:VoxelModel, radius:number, z0:number, z1:number, eaves:number, tile:number) {
  for(let x=-radius;x<=radius;x++) {
    const y=eaves+Math.floor((radius-Math.abs(x))*0.68);
    m.fill(x,y-2,z0,x,y-1,z1,oak);
    m.fill(x,y,z0,x,y+1,z1,(_,h,z)=>h===y || (z+y*3+100)%9===0 ? tile : tile+0x160e08);
    for(const z of [z0,z1]) m.fill(x,y-2,z,x,y,z,plank);
  }
  const peak=eaves+Math.floor(radius*0.68);
  m.fill(-2,peak,z0-1,2,peak+2,z1+1,0xe48040);
}

function house(kind:'home'|'inn'|'forge') {
  const m=new VoxelModel();
  const tile=kind==='home'?copper:kind==='inn'?jade:slate;
  const plaster=kind==='forge'?0xbf8875:lime;
  m.fill(-34,0,-26,34,4,26,stone);
  for(const z of [-25,25]) {
    m.fill(-32,5,z,32,33,z,plaster);
    for (let x=-31;x<=31;x++) {
      const top=55-Math.floor(Math.abs(x)*0.68);
      m.fill(x,34,z,x,top,z,Math.abs(x)<2 || Math.abs(x)%14<2 ? oak:plaster);
    }
    for(const x of [-31,-10,10,31]) m.fill(x-1,4,z-1,x+1,34,z+1,oak);
    for(const y of [6,29,33]) m.fill(-33,y,z-1,33,y+1,z+1,oak);
  }
  for(const side of [-1,1]) {
    const x=32*side;
    m.fill(x,4,-25,x,33,25,plaster);
    for(const z of [-16,0,16]) m.fill(x-1,5,z,x+1,34,z+1,oak);
    for(const y of [7,29]) m.fill(x-1,y,-26,x+1,y+1,26,plank);
    const a=20*side;
    m.fill(a-7,12,25,a+7,24,26,oak).fill(a-5,13,27,a+5,23,27,0xffbb59,lit);
    m.fill(a,13,28,a,23,28,plank).fill(a-6,18,28,a+6,18,28,plank);
    m.fill(a-8,10,26,a+8,11,30,oak).fill(a-6,12,29,a+6,13,30,0x4d882f);
    for (const b of [-4,2,5]) m.fill(a+b,14,29,a+b+1,15,30,0xff5267);
  }
  m.fill(-8,4,25,8,27,27,oak).fill(-6,4,28,6,25,28,(x)=>x%4===0?oak:tile);
  m.fill(3,13,29,4,14,30,brass).fill(-10,1,27,10,3,31,0xb49682);
  roof(m,38,-29,29,34,tile);
  m.fill(17,40,-16,24,60,-9,stone).fill(16,59,-17,25,61,-8,crimson);
  if(kind==='home') {
    m.fill(-5,38,26,5,47,26,oak).fill(-3,40,27,3,45,27,amber,lit);
  } else {
    m.fill(-14,35,26,14,44,27,oak).fill(-13,36,28,13,43,28,black);
    sign(m,kind==='inn'?'INN':'FORGE',0,38,29,kind==='inn'?amber:cyan);
  }
  return done(m,62);
}

function well() {
  const m=new VoxelModel();
  for (let y=0;y<=12;y++) collar(m,y===0 || y>=10 ? 21:19,y,1,y>=10?0xd2b590:y%4 ? 0x958380:0x5c5255);
  m.fill(-15,8,-15,15,8,15,(x,_,z)=>Math.abs(x)+Math.abs(z)<24?0x1bbad2:null);
  for (const x of [-16,16]) {
    m.fill(x-2,3,-2,x+2,36,2,oak);
    m.fill(x-3,16,-3,x+3,18,3,brass);
  }
  m.fill(-17,33,-2,17,36,2,plank);
  roof(m,22,-11,11,36,jade);
  m.fill(-1,29,0,1,33,1,iron).fill(-5,21,-4,5,29,4,brass)
    .fill(-7,20,-5,7,22,5,0xffdc62).fill(-1,17,0,1,19,2,oak);
  m.fill(-3,24,5,-2,27,5,0xffef93,lit).fill(8,11,5,8,32,5,trim);
  m.fill(-8,3,19,8,10,21,rubber);
  sign(m,'13',0,5,22,cyan);
  return done(m,54);
}

function mill() {
  const m=new VoxelModel();
  for (let y=0;y<67;y++) {
    const r=28-Math.floor(y/6);
    collar(m,r,y,1,y<9 || y%14<2 ? oak:lime);
  }
  for (let y=0;y<22;y++) collar(m,22-y,66+y,1,y%5?copper:crimson);
  m.fill(-6,0,24,6,21,28,oak).fill(-4,0,29,4,18,29,plank);
  m.fill(-4,49,14,4,55,35,oak);
  const rotor=new VoxelModel();
  for(const s of [-1,1]) {
    rotor.fill(-1,0,34,1,38*s,36,plank).fill(0,-1,34,38*s,1,36,plank);
    rotor.fill(2*s,9*s,34,9*s,37*s,35,(_,y)=>y%7?trim:oak);
    rotor.fill(9*s,-2*s,34,37*s,-9*s,35,(x)=>x%7?trim:oak);
  }
  rotor.fill(-4,-4,36,4,4,39,brass);
  return done(m,94,{model:rotor,animate(part,t) {
    part.position.y=52*MODEL_VOXEL_SIZE;
    part.rotation.z=-0.32*t;
  }});
}

function stall(ferry:boolean) {
  const m=new VoxelModel();
  for(const x of [-19,19]) m.fill(x-1,0,-9,x+1,32,-7,oak);
  for(let z=-13;z<=13;z++) {
    const y=33-Math.floor(Math.abs(z)*0.48);
    m.fill(-23,y,z,23,y+1,z,x=>Math.floor((x+25)/6)%2 ? trim : ferry ? slate : copper);
  }
  m.fill(-22,0,-7,22,10,9,(_,y)=>y%5?plank:oak).fill(-23,11,-8,23,12,10,trim);
  if(ferry) {
    m.fill(-14,14,-7,14,23,-5,rubber);
    sign(m,'FERRY',0,16,-4,amber);
    m.fill(-20,14,4,-15,21,9,acid,lit);
  } else {
    for(const x of [-16,-5,6,17]) {
      m.fill(x-4,13,-1,x+4,15,8,oak);
      m.fill(x-3,16,0,x+3,18,7,x<0?0x80bf47:0xe64a3c);
    }
  }
  return done(m,35);
}

function works() {
  const m=new VoxelModel();
  m.fill(-53,0,-35,53,3,35,iron);
  for (const z of [-31,29]) m.fill(-50,4,z,50,49,z+1,0x96a596);
  for(const s of [-1,1]) {
    m.fill(49*s,4,-31,50*s,49,29,steel);
    for (const x of [21,43]) {
      m.fill(x*s,1,28,(x+6)*s,52,34,rubber);
      m.fill((x+1)*s,9,35,(x+2)*s,44,35,cyan,lit);
    }
    for (let y=9;y<44;y+=4) m.fill(28*s,y,31,42*s,y+1,32,iron);
    for (const z of [-21,6]) m.fill(51*s,0,z,54*s,51,z+6,crimson);
  }
  m.fill(-52,48,-33,52,52,31,rubber).fill(-49,53,-29,49,53,29,steel);
  for(const x of [-41,-28,-15,14,27,40]) m.fill(x-3,54,-18,x+3,55,16,iron);
  m.fill(-20,4,30,20,41,32,black).fill(-16,4,33,16,34,34,iron);
  m.fill(-1,5,35,1,34,35,black).fill(-18,7,35,18,12,35,hazard);
  m.fill(-23,36,32,23,51,36,rubber);
  sign(m,'MCORP',0,39,37,cold,2);
  sign(m,'W1',0,19,36,amber,2);
  m.fill(-17,34,35,17,35,36,cyan,lit);
  m.fill(31,52,-17,34,80,-14,steel).fill(30,81,-18,35,85,-13,red,lit);
  return done(m,86);
}

function valve() {
  const m=new VoxelModel();
  m.fill(-6,0,-5,6,2,5,iron).fill(-3,2,-4,3,25,0,steel);
  m.fill(-5,21,1,5,26,2,black).fill(-4,22,3,4,25,3,red,lit);
  for(let x=-7;x<=7;x++) for(let y=-7;y<=7;y++) {
    const r=Math.hypot(x,y);
    if(r<7.8 && (r>5 || Math.abs(x)<1.5 || Math.abs(y)<1.5)) m.fill(x,y+11,1,x,y+11,4,crimson);
  }
  m.fill(-1,10,5,1,12,6,brass);
  const lamp=new VoxelModel().fill(-4,22,4,4,25,4,acid,lit);
  return done(m,27,{model:lamp,animate(part,_t,_seed,used){part.visible=!!used;}});
}

function waypost() {
  const m=new VoxelModel().fill(-1,0,-1,1,27,1,oak);
  m.fill(-8,17,1,7,22,2,plank).fill(-7,10,1,6,15,2,plank);
  sign(m,'W1',0,18,3,trim);
  m.fill(-2,26,-2,2,29,2,amber,lit);
  return done(m,30);
}

function hatch() {
  const m=new VoxelModel().fill(-7,0,-7,7,2,7,iron).fill(-6,3,-6,6,3,6,hazard)
    .fill(-4,4,-4,4,4,4,black).fill(-6,3,-7,6,13,-4,rubber);
  sign(m,'W1',0,7,-3,cyan);
  return done(m,14);
}

export const MERIDIAN_BUILDERS = {
  bellWell:well, meridianHouse:()=>house('home'), meridianInn:()=>house('inn'), meridianForge:()=>house('forge'),
  meridianMarket:()=>stall(false), meridianMill:mill, meridianPier:()=>stall(true), meridianWorks:works,
  meridianValve:valve, meridianSign:waypost, meridianHatch:hatch,
};
