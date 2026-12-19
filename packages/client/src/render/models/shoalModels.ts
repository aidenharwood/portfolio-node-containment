import { noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE as glow, VOXEL_GLASS } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import type { AnimatedPart, ObjectModelParts } from './objectModels.ts';

const jade = 0x147371, patina = 0x44aa91, deep = 0x163f4a, ink = 0x152535;
const oak = 0x753c31, pine = 0xca7445, gold = 0xffb63f, bronze = 0xaf5c2d;
const sun = 0xffdb76, cream = 0xffe7b4, salt = 0xfff6d7, red = 0xd73e26, vermilion = 0xff6834;
const sea = 0x64eee1;
const done = (base: VoxelModel, heightVoxels: number, ...animated: AnimatedPart[]): ObjectModelParts => ({ base, heightVoxels, animated });

function disc(m: VoxelModel, y: number, r: number, color: number, inner = 0) {
  for (let x = -r; x < r; x++) for (let z = -r; z < r; z++) {
    const d = Math.hypot(x+0.5,z+0.5);
    if (d < r && d >= inner) m.set(x,y,z,color);
  }
}

function pennant(m: VoxelModel, y: number, length: number) {
  for (let x = 1; x <= length; x++) {
    const dip = Math.round(Math.sin(5*x/length));
    const w = Math.ceil((length-x+1)/3);
    m.fill(x,y-w+dip,0,x,y+w+dip,0,x < 3 ? gold : red);
    if (Math.abs(x-6) < 3) m.fill(x,y+dip-2+Math.abs(x-6),0,x,y+dip+2-Math.abs(x-6),0,cream);
  }
}

// Octagonal gallery above a battered conical foundation. Hollow rings keep
// the silhouette round without filling the interior with invisible voxels.
function beacon(): ObjectModelParts {
  const m = new VoxelModel();
  for (let y=0; y<36; y++) {
    const r = y < 4 ? 19 : y < 7 ? 17 : 16 - Math.floor((y-6)/6);
    const c = y === 3 || y === 7 || y === 31 ? gold : y < 3 ? deep : y < 7 ? jade : y >= 17 && y < 26 ? red : cream;
    disc(m,y,r,c,r-2);
    if (y === 0 || y === 4 || y === 7 || y % 6 === 0) disc(m,y,r,c);
    if (y === 16 || y === 26) disc(m,y,r+1,bronze,r-1);
  }
  // Recessed arched door, fanlight and radial buttresses.
  for (let x=-6;x<=6;x++) {
    const h = Math.round(10 + Math.sqrt(36-x*x));
    m.fill(x,0,14,x,h,18,deep);
    if (Math.abs(x)<5) m.fill(x,1,18,x,h-2,18,x%3 === 0 ? oak : pine);
    m.fill(x,h,18,x,h+1,19,gold);
  }
  for (const x of [-6,6]) m.fill(x,0,18,x,10,19,gold);
  m.fill(-4,10,19,4,10,19,bronze).fill(-2,11,19,2,13,19,sun,glow).fill(2,5,19,3,5,19,gold);
  for (let i=0;i<8;i++) {
    const a = i*Math.PI/4, X = Math.sin(a), Z = Math.cos(a);
    for (let y=20; y<25; y++) {
      const x=Math.round(X*14), z=Math.round(Z*14);
      m.fill(x-1,y,z-1,x+1,y,z+1,y === 20 || y === 24 ? gold : deep);
      if (y>20 && y<24) m.set(Math.round(X*16),y,Math.round(Z*16),sun,glow);
    }
    const x = Math.round(X*15), z = Math.round(Z*15);
    m.fill(x,38,z,x,43,z,deep);
    m.fill(Math.round(X*10),39,Math.round(Z*10),Math.round(X*10),54,Math.round(Z*10),deep);
  }
  for (let y=34;y<=39;y++) disc(m,y,Math.min(17,y-20),y===37 ? gold : deep);
  disc(m,43,16,bronze,14);
  disc(m,44,16,gold,15);
  for (let y=40;y<=53;y++) disc(m,y,10,y<42 || y>51 ? bronze : 0,9);
  for (let y=42;y<=51;y++) for (let x=-10;x<10;x++) for (let z=-10;z<10;z++) {
    const d=Math.hypot(x+0.5,z+0.5);
    if (d>=9 && d<10) m.set(x,y,z,0xffcf63,VOXEL_GLASS);
  }
  m.fill(-3,41,-3,2,52,2,sun,glow);
  const mirror = new VoxelModel().fill(-5,42,-6,4,51,-5,gold).fill(-2,44,6,1,49,7,salt,glow);
  for (let y=54;y<=65;y++) disc(m,y,Math.max(2,Math.floor(15-(y-54)*1.2)),y === 54 ? gold : y % 3 ? jade : patina);
  m.fill(-1,65,-1,1,67,1,gold).fill(0,67,0,0,77,0,bronze).set(0,78,0,sun,glow);
  pennant(m,72,16);
  return done(m,79,{ model: mirror, animate(part,t) { part.rotation.y = t * 0.86; } });
}

function loft(): ObjectModelParts {
  const m = new VoxelModel().fill(-18,0,-14,17,1,13,deep);
  for (let y=2; y<=20; y++) {
    const c = y===5 || y===20 ? oak : y<5 ? jade : cream;
    for (const z of [-14,13]) m.fill(-18,y,z,17,y,z,c);
    for (const x of [-18,17]) m.fill(x,y,-14,x,y,13,c);
  }
  for (const x of [-17,-6,5,16]) m.fill(x-1,1,13,x,20,14,oak);
  m.fill(-5,1,14,4,15,14,(x)=> x%3 ? jade : deep).fill(-5,14,15,5,15,15,bronze);
  for (const x of [-12,10]) {
    m.fill(x-3,6,14,x+3,14,14,deep).fill(x-2,7,15,x+2,13,15,sun,glow);
    m.fill(x,7,15,x,13,15,oak).fill(x-3,10,15,x+3,10,15,oak).fill(x-4,5,14,x+4,6,16,pine);
  }
  for (let y=21;y<=34;y++) {
    const r=18-Math.floor(Math.sqrt((y-21)*20));
    m.fill(-21,y,-r,20,y,r,y===21 ? gold : y%3===0 ? patina : jade);
    for(const x of [-21,-15,-8,0,8,15,20]) m.fill(x,y+1,-r,x,y+1,r,deep);
  }
  m.fill(-21,35,-2,20,36,2,bronze).fill(-21,37,0,20,37,0,gold);
  m.fill(9,30,-7,12,40,-4,red).fill(8,40,-8,13,41,-3,cream);
  return done(m,42);
}

function awning(): ObjectModelParts {
  const m = new VoxelModel();
  for(const x of [-21,20]) for(const z of [-12,11]) m.fill(x,0,z,x+1,32,z+1,oak);
  for (let x=-24;x<24;x++) {
    const c = (x+24)%12 < 6 ? red : salt;
    for(let z=-16;z<17;z++) {
      const y = 37 - Math.floor(Math.sqrt(Math.abs(z)*5));
      m.fill(x,y-1,z,x,y,z,c);
    }
    m.fill(x,25 + ((x+24)%6===0 ? 2 : 0),16,x,29,16,c);
  }
  m.fill(-20,0,7,19,10,13,jade).fill(-22,11,6,21,12,14,pine);
  for(let x=-18;x<=17;x+=6) m.fill(x,13,8,x+3,15,11,x%12 ? gold : vermilion);
  return done(m,38);
}

function skiff(): ObjectModelParts {
  const m = new VoxelModel();
  for (let x=-23;x<23;x++) {
    const r=Math.round(13 - Math.pow(x/23,2)*10);
    for(let y=0;y<9;y++) m.fill(x,y,-r-Math.floor(y/3),x,y,r+Math.floor(y/3),y===8 ? gold : y>5 ? cream : jade);
    m.fill(x,8,-r,x,8,r,oak);
  }
  m.fill(-1,8,-1,0,50,0,oak).fill(-18,44,0,18,45,0,pine);
  for (let y=16;y<44;y++) {
    const z=Math.round(Math.sin((y-16)*Math.PI/28)*6);
    m.fill(-16,y,z,16,y,z,(x)=> (x+16)%10 < 5 ? red : cream);
  }
  return done(m,51);
}

function tree(seed: number): ObjectModelParts {
  const m = new VoxelModel();
  const h = 33 + seed%12;
  for (let y=0;y<h;y++) {
    const x = Math.floor(y*y/180);
    m.fill(x-2, y,-2,x+1,y,1,y%5===0 ? oak : 0x553532);
  }
  for (const [u,v,w,r] of [[-6,h-13,1,9],[9,h-9,0,11],[2,h-3,-6,10],[8,h,3,9]] as const) {
    for(let x=-r;x<=r;x++) for(let z=-r;z<=r;z++) {
      const f = noise3((x+u)>>1,seed,(z+w)>>1);
      const d = Math.hypot(x*0.84,z) + f*2;
      if (d >= r) continue;
      const y = v + Math.floor((r-d)*0.65);
      m.fill(x+u,v-2,z+w,x+u,y,z+w,0x124e44).fill(x+u,y-1,z+w,x+u,y,z+w,f<0.25 ? 0x39865b : f<0.73 ? 0x237354 : 0x6f9949);
    }
  }
  return done(m,h+7);
}

function lens(): ObjectModelParts {
  const m = new VoxelModel();
  for (let y=0;y<=10;y++) disc(m,y,y<3 || y>8 ? 7 : 4, y%3 === 0 ? gold : jade);
  for (let x=-9;x<=9;x++) for (let y=-9;y<=9;y++) {
    const d=Math.hypot(x,y);
    if (d < 8) m.fill(x,y+19,-1,x,y+19,1,d>=6 ? bronze : sea,d>=6 ? undefined : glow);
    if (d >= 6 && d < 7.5) m.set(x,y+19,2,gold);
    if (d < 3) m.set(x,y+19,2,salt,glow);
    if (d >= 8 && d < 9.5 && (x*y===0 || Math.abs(x)===Math.abs(y))) m.set(x,y+19,0,gold);
  }
  for (const x of [-8,8]) m.fill(x,10,-1,x,19,1,deep).fill(x,18,-1,x,20,1,gold);
  m.fill(-8,10,0,8,11,0,gold);
  return done(m,29);
}

function fitting(kind: 'kiln'|'press'|'still'|'kettle'|'chest'|'orders'): ObjectModelParts {
  const m = new VoxelModel();
  for(const x of [-7,5]) for (const z of [-5,3]) m.fill(x,0,z,x+1,9,z+1,oak);
  m.fill(-7,3,-5,6,8,4,jade).fill(-8,9,-6,7,10,5,gold);
  if (kind==='press') {
    m.fill(-7,10,-4,-4,23,0,deep).fill(-7,21,-4,5,23,1,red);
    m.fill(0,16,-2,2,25,0,bronze).fill(-2,15,-3,4,16,3,deep).fill(-5,26,0,6,26,0,gold);
    m.fill(-3,11,-3,5,12,3,cream);
    return done(m,27);
  }
  if (kind==='still') {
    for(const x of [-4,4]) m.fill(x-2,11,-2,x+1,19,1,sea,glow).fill(x-2,19,-2,x+1,20,1,bronze).fill(x,20,0,x,24,0,gold);
    m.fill(-4,24,0,4,24,0,gold);
    return done(m,25);
  }
  if (kind==='orders') {
    m.fill(-8,9,-2,7,25,0,oak).fill(-9,25,-3,8,26,1,red);
    for (const x of [-6,1]) m.fill(x,13,-1,x+4,23,1,cream).fill(x+2,22,2,x+2,23,2,gold).fill(x+1,19,2,x+3,19,2,bronze).fill(x+1,17,2,x+2,17,2,bronze);
    return done(m,27);
  }
  if (kind==='chest') {
    for(let y=11;y<=15;y++) disc(m,y,16-y,jade);
    m.fill(-7,11,-4,6,14,3,patina);
    for (const x of [-6,4]) m.fill(x,2,-5,x+1,14,5,bronze);
    m.fill(-1,7,5,1,11,6,gold).set(0,9,7,ink);
    return done(m,16);
  }
  const kiln = kind === 'kiln';
  for(let y=10;y<=19;y++) disc(m,y, y===19 ? 8 : 7, y===19 ? bronze : kiln ? red : deep);
  disc(m,20,6,kiln ? vermilion : 0x894322);
  m.fill(-3,12,6,2,16,6,ink).fill(-2,12,7,1,15,7,vermilion,glow).fill(-1,12,8,0,14,8,sun,glow);
  if (kiln) m.fill(2,18,-5,5,29,-2,deep).fill(1,28,-6,6,29,-1,gold);
  else m.fill(-5,19,0,-5,25,0,pine).fill(-4,23,1,4,23,1,cream).fill(4,20,0,5,25,0,pine);
  return done(m,kiln ? 30 : 26);
}

function cluster(seed: number, kind: 'plant'|'stone'|'glass'|'wreck') {
  const m = new VoxelModel();
  let top=0;
  for(let i=0;i<9;i++) {
    const x=Math.floor(noise3(i,seed,0)*12)-6, z=Math.floor(noise3(i,seed,1)*12)-6;
    const y=Math.floor(noise3(i,seed,2)*10)+3;
    top=Math.max(top,y+2);
    if(kind==='plant') m.fill(x,0,z,x,y,z,0x398546).fill(x-2,y-3,z-2,x+1,y,z+1,i%3 ? 0x76b847 : 0xed6835);
    if(kind==='glass') m.fill(x-1,0,z-1,x+1,y,z+1,jade).fill(x-1,y-3,z-1,x+1,y,z+1,sea,glow).set(x,y+1,z,salt,glow);
    if(kind==='stone') m.fill(x-3,0,z-3,x+2,y,z+2,0x3b4a54).fill(x-3,y,z-3,x+2,y,z+2,i%4 ? 0x627479 : 0xe79e3b);
    if(kind==='wreck') m.fill(x-2,0,z-1,x+1,y,z+1,i%2 ? bronze : deep).fill(x-3,y,z-2,x+2,y+1,z+2,i%2 ? 0x91b2ac : red);
  }
  return done(m,top);
}

export const SHOAL_BUILDERS = {
  shoalBeacon: beacon, shoalLens: lens, shoalSkiff: skiff, shoalLoft: loft, shoalAwning: awning, shoalPine: tree,
  shoalLight: () => {
    const m = new VoxelModel().fill(-2,0,-2,1,12,1,oak);
    for (const y of [2,9,13,22]) disc(m,y,4,gold);
    m.fill(-2,14,-2,1,21,1,sun,glow);
    for(let y=23;y<=26;y++) disc(m,y,27-y,jade);
    return done(m,27);
  },
  shoalGull: () => done(new VoxelModel().fill(-1,0,0,1,2,0,gold).fill(-2,2,-3,2,5,2,salt)
    .fill(-1,5,1,1,8,3,cream).fill(-1,6,4,1,6,5,gold).fill(-3,3,-4,-2,4,1,deep)
    .fill(2,3,-4,3,4,1,deep).set(-1,7,3,ink).set(1,7,3,ink),9),
  shoalBanner: () => {
    const m = new VoxelModel().fill(-3,0,-3,2,4,2,deep).fill(-1,4,-1,0,38,0,bronze).fill(-2,38,-2,1,40,1,gold);
    pennant(m,31,17);
    return done(m,41);
  },
  shoalKiln: () => fitting('kiln'), shoalPress: () => fitting('press'), shoalStill: () => fitting('still'),
  shoalKettle: () => fitting('kettle'), shoalChest: () => fitting('chest'), shoalOrders: () => fitting('orders'),
  shoalShale: (seed: number) => cluster(seed,'stone'), shoalSpring: (seed: number) => cluster(seed,'glass'),
  shoalFlower: (seed: number) => cluster(seed,'plant'), shoalWreck: (seed: number) => cluster(seed,'wreck'),
};
