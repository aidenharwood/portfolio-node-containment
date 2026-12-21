import { CLINIC_BUILDERS } from './clinicModels.ts';
import { SPILL_BUILDERS } from './spillModels.ts';
import { RINSE_ROW_BUILDERS } from './rinseRowModels.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import { VOXEL_EMISSIVE as lit } from '../voxel/voxelKinds.ts';
import { MODEL_VOXEL_SIZE } from '../world/worldScale.ts';
import { black, rubber, iron, steel, white, crimson, red, hot, cyan, cold, acid, amber, done, sign, hazard, collar } from './siteParts.ts';

const plum=0x402b53, blue=0x234460, pink=0xff288f, orange=0xff661e;

// Keep the high-rises hollow. The setbacks give the roofs a readable
// silhouette from street level and from the steep mobile camera.
function shell(m:VoxelModel,w:number,d:number,y:number,top:number,tint:number) {
  for (const s of [-1,1]) {
    m.fill(-w,y,s*d,w,top,s*d,tint);
    m.fill(s*w,y,-d,s*w,top,d,tint);
  }
  m.fill(-w,y,-d,w,y,d,black).fill(-w,top,-d,w,top,d,steel);
}

function aircon(m:VoxelModel,x:number,y:number,z:number) {
  m.fill(x-5,y,z-4,x+5,y+5,z+4,iron).fill(x-4,y+6,z-3,x+4,y+6,z+3,black);
  for(let i=-3;i<=3;i+=2) m.fill(x+i,y+7,z-3,x+i,y+7,z+3,steel);
  for(let i=0;i<3;i++) m.fill(x-4,y+i*2,z+5,x+4,y+i*2,z+5,rubber);
}

function aerial(m:VoxelModel,x:number,y:number,z:number) {
  m.fill(x-2,y,z-2,x+2,y+5,z+2,rubber).fill(x,y+6,z,x,y+19,z,steel);
  for (const h of [9,13]) m.fill(x-3,y+h,z,x+3,y+h,z,iron);
  m.fill(x-1,y+20,z-1,x+1,y+21,z+1,red,lit);
}

function tenement(seed=0) {
  const m=new VoxelModel();
  const accent=[pink,hot,amber,cyan][seed%4]!;
  const blade=['PODS','RENT','BEDS','PODS'][seed%4]!;
  shell(m,24,18,0,44,seed%2?iron:blue);
  shell(m,21,16,45,56,plum);
  for(const s of [-1,1]) {
    // Modular sleeping pods, exposed service risers and window visors.
    for(let floor=0;floor<4;floor++) {
      const y=13+floor*10;
      const z=s*(floor===3?17:19);
      for(let i=-2;i<=2;i++) {
        const x=i*8, on=(floor*5+i+5+seed)%7;
        m.fill(x-3,y,z,x+3,y+6,z+s,black);
        m.fill(x-2,y+1,z+s*2,x+2,y+4,z+s*2,on<2?0x20406a:on===2?hot:on===3?0xf69240:0x36bde4,on<2?undefined:lit);
        m.fill(x-3,y+5,z+s*2,x+3,y+6,z+s*3,on===3?crimson:steel);
        if(on%2) m.fill(x,y+1,z+s*3,x,y+4,z+s*3,rubber);
      }
      const side=floor===3?22:25;
      m.fill(side*s,y,-14,side*s,y+5,14,black);
      for(let i=-12;i<=12;i+=6) m.fill(side*s,y+1,i,side*s,y+3,i+2, i===0?amber:0x4089b9,lit);
    }
    m.fill(22*s,0,19,24*s,44,21,black).fill(23*s,2,22,23*s,43,22,cyan,lit);
    m.fill(25*s,0,-15,26*s,44,-12,steel);
    m.fill(25*s,0,10,26*s,44,13,crimson);
    for(let y=4;y<=44;y+=10) m.fill(25*s,y,-16,27*s,y+1,15,rubber);
  }
  m.fill(-22,0,19,22,12,20,blue).fill(-8,0,20,8,10,21,black);
  m.fill(-6,0,22,6,9,22,iron).fill(0,0,22,0,9,22,rubber);
  m.fill(-18,10,21,18,11,23,black).fill(-15,10,23,15,10,23,cold,lit);
  for(const y of [2,4,6,8]) m.fill(10,y,21,21,y,21,rubber);
  // Blade sign spans multiple storeys and projects beyond the sill.
  m.fill(-22,4,21,-13,42,22,crimson).fill(-21,5,23,-14,41,23,black);
  for (const [i,c] of [...blade].entries()) sign(m,c,-17,33-i*8,24,accent);
  m.fill(-22,4,24,-22,42,24,accent,lit);
  aircon(m,-12,57,-7); aircon(m,1,57,-7);
  aerial(m,17,57,2);
  m.fill(-18,57,10,15,58,12,rubber).fill(-16,59,11,12,59,11,accent,lit);
  return done(m,79);
}

function uplinkTower() {
  const m=new VoxelModel();
  shell(m,16,16,0,64,blue);
  shell(m,11,11,65,75,steel);
  for(const s of [-1,1]) {
    for(let y=6;y<62;y+=6) {
      m.fill(-15,y,17*s,15,y+3,17*s,black).fill(17*s,y,-16,17*s,y+3,16,black);
      m.fill(-13,y+1,17*s,13,y+1,17*s,y%12?cyan:0x32669e,lit);
      m.fill(17*s,y+1,-13,17*s,y+1,13,y%12?0x3683ad:cyan,lit);
    }
    for(const z of [-14,14]) {
      m.fill(14*s,0,z-2,18*s,67,z+2,rubber);
      m.fill(19*s,7,z,19*s,64,z,acid,lit);
    }
    m.fill(-6,0,18*s,6,70,18*s,steel).fill(-5,0,19*s,5,68,19*s,black);
  }
  for(const [i,c] of [...'MCORP'].entries()) sign(m,c,0,56-i*12,20,cold,2);
  aerial(m,0,76,0);
  return done(m,98);
}

function shop(clinic:boolean) {
  const m=new VoxelModel(), paint=clinic?white:0xdc6425, light=clinic?acid:amber;
  shell(m,21,12,0,21,clinic?blue:iron);
  for(const s of [-1,1]) {
    m.fill(s*22,0,-13,s*23,22,13,rubber).fill(s*23,11,-11,s*23,12,11,light,lit);
    m.fill(13*s,0,13,21*s,17,14,paint).fill(15*s,1,15,20*s,14,15,rubber);
    m.fill(16*s,10,16,19*s,13,16,light,lit);
    for(let i=2;i<8;i+=2) m.fill(16*s,i,16,19*s,i,16,steel);
  }
  m.fill(-12,0,13,12,15,13,black).fill(-10,0,14,10,10,14,blue);
  for (let i=0;i<=10;i+=2) m.fill(-10,i,15,10,i,15,iron);
  m.fill(-22,14,14,22,17,16,black).fill(-20,15,16,20,15,16,light,lit);
  m.fill(-20,18,11,20,29,15,black).fill(-19,30,13,19,30,15,paint);
  sign(m,clinic?'MED':'RIG',0,19,16,light,2);
  if(clinic) {
    m.fill(-5,29,10,5,41,14,rubber).fill(-1,31,15,1,39,15,acid,lit).fill(-4,34,15,4,36,15,acid,lit);
  } else {
    for (const s of [-1,1]) for (let i=0;i<4;i++) m.fill((14+i)*s,20+i,16,(14+i)*s,23+i,16,orange,lit);
  }
  aircon(m,-12,22,-4); aircon(m,2,22,-4);
  for(const x of [13,18]) m.fill(x,22,-10,x+2,33,-7,rubber).fill(x,30,-10,x+2,31,-7,paint);
  return done(m,clinic?42:34);
}

function rationScanner() {
  const m=new VoxelModel();
  collar(m,22,0,3,rubber);
  collar(m,21,3,2,red,true);
  collar(m,20,5,3,steel);
  m.fill(-17,0,-14,17,9,14,iron).fill(-9,9,-11,9,30,0,black);
  m.fill(-10,8,8,10,17,15,black).fill(-9,10,16,9,15,17,blue);
  sign(m,'ID',0,10,18,cold);
  for(const s of [-1,1]) {
    m.fill(15*s,8,-9,19*s,37,6,rubber).fill(16*s,12,7,18*s,34,7,crimson);
    m.fill(17*s,15,8,17*s,32,8,red,lit).fill(14*s,35,-7,20*s,40,5,hazard);
    m.fill(16*s,41,-5,18*s,42,2,red,lit);
  }
  // Circular optical housing and moving retinal aperture.
  for(let x=-16;x<=16;x++) for(let y=-16;y<=16;y++) {
    const d=Math.hypot(x,y);
    if(d>16.5) continue;
    m.fill(x,34+y,-6,x,34+y,4,d>14?iron:black);
    if(d>11 && d<13.5) m.fill(x,34+y,5,x,34+y,6,red,lit);
    if(d<=10) m.set(x,34+y,5,d<9?0x621039:crimson);
    if(d>14.5 && (Math.abs(x)<2 || Math.abs(y)<2)) m.set(x,34+y,5,cold,lit);
  }
  const lens=new VoxelModel();
  for(let x=-6;x<=6;x++) for(let y=-6;y<=6;y++) {
    const d=Math.hypot(x,y);
    if(d<6) lens.fill(x,y+34,6,x,y+34,9,d<3?black:red,d<3?undefined:lit);
  }
  lens.fill(-4,36,10,-2,38,10,cold,lit);
  const beam=new VoxelModel().fill(-11,0,11,11,0,11,hot,lit);
  return done(m,51,{model:lens,animate(part,t){
    part.position.x=MODEL_VOXEL_SIZE*3*Math.tanh(Math.sin(t*1.4)*4);
    part.scale.y=1-0.85*Math.max(0,Math.sin(t*1.8))**64;
    part.position.y=34*MODEL_VOXEL_SIZE*(1-part.scale.y);
  }},{model:beam,animate(part,t){
    part.position.y=MODEL_VOXEL_SIZE*(34+10*Math.cos(t*2.2));
  }});
}

function counter(label:'BUS'|'EEL'|'BOLT'|'CUP') {
  const [glow,trim,letter] = ({
    BUS:[cyan,blue,cold], EEL:[hot,crimson,amber], BOLT:[cyan,blue,cyan], CUP:[amber,orange,cold],
  } as const)[label];
  const m=new VoxelModel();
  m.fill(-22,0,-12,21,3,12,black).fill(-21,3,-11,20,11,11,trim);
  m.fill(-22,11,-13,21,13,13,steel).fill(-20,7,12,19,8,12,glow,lit);
  m.fill(-20,13,-12,20,30,-9,rubber).fill(-18,17,-8,18,24,-8,iron);
  for(const s of [-1,1]) {
    m.fill(19*s,13,6,21*s,29,9,rubber).fill(20*s,15,10,20*s,27,10,glow,lit);
    for(const y of [17,21,25]) m.fill(s*13,y,-7,s*16,y+1,-6,y===21?amber:acid,lit);
  }
  m.fill(-23,28,-15,22,32,14,trim).fill(-22,29,15,21,30,15,glow,lit);
  for(let i=-22;i<22;i+=6) m.fill(i,33,-14,i+2,33,12,iron);
  m.fill(-18,31,9,18,44,14,black);
  sign(m,label,0,33,15,letter,2);
  if(label==='BUS') {
    m.fill(-8,13,3,8,21,9,black).fill(-6,16,10,6,20,10,cyan,lit);
    aerial(m,-18,34,-8);
    return done(m,56);
  }

  // A common green payment pad distinguishes usable counters from signs.
  m.fill(10,13,6,17,21,12,rubber).fill(11,16,13,16,20,13,acid,lit);
  m.fill(12,14,13,15,14,13,white).fill(10,8,13,17,10,13,black);
  if(label==='BOLT') {
    m.fill(-16,5,12,5,13,14,hazard).fill(-14,6,15,3,12,15,black);
    m.fill(-13,7,15,2,8,15,cyan,lit);
    for(let x=-15;x<=3;x+=3) m.fill(x,14,-1,x+1,15,12,iron);
    m.fill(-12,16,2,-6,18,9,steel).fill(-2,16,3,4,20,8,orange);
    aircon(m,10,34,-6);
    const claw = new VoxelModel().fill(-3,24,1,3,27,5,steel).fill(-2,23,2,2,24,4,cyan,lit);
    for (const x of [-4,4]) claw.fill(x,20,1,x,24,6,amber);
    return done(m,45,{model:claw,animate(part,t) {
      part.position.x=(-5+Math.sin(t*1.4)*7)*MODEL_VOXEL_SIZE;
    }});
  }
  if(label==='CUP') {
    // Two bowls already waiting, and a steaming cup on the awning.
    for (const x of [-11,1]) {
      m.fill(x-3,14,2,x+3,16,8,white).fill(x-4,17,1,x+4,18,9,crimson);
      m.fill(x-3,19,2,x+3,19,8,amber).fill(x+1,19,4,x+1,24,4,orange);
    }
    for(let y=0;y<9;y++) {
      const w=5+Math.floor(y/2);
      m.fill(-w,40+y,-6,w,40+y,5,y===7?orange:white);
    }
    m.fill(-7,49,-5,7,49,4,amber,lit).fill(-6,34,-5,6,39,4,rubber);
    const steam=new VoxelModel();
    for(const x of [-4,0,4]) for(let y=0;y<6;y++) steam.set(x+(y%4<2?0:1),51+y,1,cold,lit);
    return done(m,60,{model:steam,animate(part,t) {
      part.position.y=(1+Math.sin(t*2))*MODEL_VOXEL_SIZE;
      part.position.x=Math.sin(t*2.5)*MODEL_VOXEL_SIZE;
    }});
  }
  for(const x of [-13,-4,5]) m.fill(x-3,14,1,x+3,15,8,black).fill(x-2,16,2,x+2,16,7,x<0?orange:0xc9d761);
  for(const x of [-15,15]) m.fill(x-2,22,9,x+2,27,13,red,lit).fill(x-2,23,14,x+2,23,14,rubber);
  return done(m,45);
}

// Pressurised filters behind W1. The three inward arrows also appear
// around the drained reservoir below ground.
function filterTower() {
  const m=new VoxelModel();
  collar(m,19,0,6,rubber);
  collar(m,15,6,43,steel);
  collar(m,13,48,4,iron);
  for(let x=-12;x<=12;x++) for(let z=-12;z<=12;z++) {
    if(Math.abs(x)+Math.abs(z)<=18) m.fill(x,51,z,x,52,z,rubber);
  }
  for(const h of [7,14,38,46]) {
    collar(m,17,h,3,black);
    collar(m,17,h+1,1,h<10?amber:red,true);
  }
  for (const s of [-1,1]) {
    m.fill(16*s,1,-4,18*s,48,0,crimson).fill(17*s,1,2,19*s,47,4,iron);
    m.fill(16*s,48,-4,5*s,50,0,crimson).fill(5*s,50,-4,7*s,55,0,crimson);
    m.fill(10*s,11,11,12*s,45,13,rubber).fill(11*s,19,14,11*s,36,14,amber,lit);
  }
  m.fill(-6,17,15,6,37,16,black);
  for(let x=-8;x<=8;x++) for(let y=-8;y<=8;y++) {
    const d=Math.hypot(x,y);
    if (d>8) continue;
    const phi=Math.atan2(x,y);
    const a=phi-Math.round(phi*3/(Math.PI*2))*Math.PI*2/3;
    const v=Math.cos(a)*d;
    const arrow=v>=2 && v<=5 && (Math.abs(Math.sin(a)*d)<v-1 || Math.abs(a)<0.18);
    m.fill(x,27+y,16,x,27+y,17,d>6.7||arrow?white:black);
  }
  m.fill(-2,53,-2,2,57,2,iron).fill(-1,58,-1,1,59,1,red,lit);
  return done(m,60);
}

function works() {
  const m=new VoxelModel();
  shell(m,25,14,0,24,steel);
  shell(m,22,11,25,30,iron);
  for(const s of [-1,1]) {
    const x=20*s;
    m.fill(x-5,0,14,x+5,31,17,white).fill(x-4,2,18,x+4,25,18,rubber);
    m.fill(x-1,4,19,x+1,23,19,red,lit);
    m.fill(x-4,26,18,x+4,29,19,hazard);
    for(const z of [-11,-3,5]) m.fill(26*s,0,z,27*s,27,z+3,rubber).fill(27*s,8,z,27*s,11,z+3,crimson);
    m.fill(x-2,31,-6,x+2,36,0,black).fill(x-1,37,-5,x+1,39,-1,red,lit);
  }
  m.fill(-14,0,15,14,18,15,black).fill(-13,0,16,13,16,16,iron);
  for(let y=3;y<=16;y+=3) m.fill(-13,y,16,13,y,16,steel);
  m.fill(0,0,17,0,16,17,rubber).fill(-13,2,17,13,4,17,hazard);
  m.fill(-15,17,15,15,20,19,black).fill(-12,18,19,12,18,19,red,lit);
  m.fill(-15,21,14,15,30,18,crimson).fill(-14,22,19,14,29,19,black);
  sign(m,'MCORP',0,23,20,cold);
  sign(m,'W1',0,6,18,amber,2);
  aerial(m,-12,31,-8);
  aircon(m,12,31,3);
  for(let x=-7;x<=7;x+=3) m.fill(x,31,-8,x,32,9,steel);
  return done(m,53);
}

function bike() {
  const m=new VoxelModel();
  for(const x of [-10,10]) {
    for(let dx=-5;dx<=5;dx++) for(let dy=-5;dy<=5;dy++) {
      const r=Math.hypot(dx,dy);
      if(r<5.4) m.fill(x+dx,5+dy,-2,x+dx,5+dy,2,r<2?iron:r<3.5?cyan:black,r>=2&&r<3.5?lit:undefined);
    }
  }
  m.fill(-10,7,-3,10,9,3,iron).fill(-5,3,-3,5,8,3,rubber).fill(-4,4,4,4,5,4,pink,lit);
  m.fill(-13,10,-3,-4,12,3,crimson).fill(-14,11,-2,-14,12,2,red,lit);
  m.fill(-6,9,-2,2,10,2,black).fill(1,9,-3,10,12,3,orange).fill(11,10,-2,13,11,2,cold,lit);
  m.fill(6,13,-2,9,15,2,blue).fill(4,14,-5,5,14,5,steel);
  return done(m,16);
}

function lamp() {
  const m=new VoxelModel().fill(-4,0,-4,4,3,4,iron).fill(-2,4,-2,2,9,2,hazard);
  m.fill(-1,10,-1,1,35,1,rubber).fill(-2,34,-2,2,38,2,steel);
  m.fill(-4,37,-3,4,43,3,black).fill(-3,38,-4,3,41,4,cyan,lit);
  m.fill(-4,40,-4,4,40,4,blue).fill(-5,44,-4,5,44,4,iron);
  return done(m,45);
}

function box(phone:boolean) {
  const m=new VoxelModel().fill(-7,0,-6,7,30,5,phone?iron:plum);
  m.fill(-6,2,6,6,28,6,rubber).fill(-6,27,7,6,28,7,phone?amber:pink,lit);
  if(phone) {
    m.fill(-5,15,7,2,24,7,blue).fill(-4,16,8,1,22,8,acid,lit);
    m.fill(3,12,7,5,24,7,amber).fill(-4,12,7,1,13,7,steel);
  } else {
    for(let y=12;y<=23;y+=5) for(let x=-5;x<=4;x+=3) m.fill(x,y,7,x+1,y+2,7,x>2?cyan:pink,lit);
    m.fill(-4,4,7,3,7,7,black).fill(-4,8,7,3,8,7,cyan,lit);
    m.fill(4,6,7,6,9,7,acid,lit);
    m.fill(-5,31,-1,5,40,4,black).fill(-1,32,5,1,38,5,pink,lit).fill(-3,34,5,3,36,5,pink,lit);
  }
  return done(m,phone?31:41);
}

function drums() {
  const m=new VoxelModel();
  collar(m,7,0,17,crimson);
  for(const y of [0,5,14]) collar(m,7,y,2,rubber);
  collar(m,7,11,2,amber,true);
  m.fill(-5,16,-5,5,16,5,steel).fill(1,17,1,3,17,3,black);
  return done(m,18);
}

function barrier() {
  const m=new VoxelModel().fill(-23,0,-5,23,4,5,iron).fill(-23,5,-3,23,12,3,hazard);
  for(const x of [-20,20]) m.fill(x-2,0,-6,x+2,17,6,rubber).fill(x-1,18,-2,x+1,20,2,red,lit);
  m.fill(-22,12,-3,22,14,3,rubber).fill(-16,13,-4,16,13,4,red,lit);
  return done(m,21);
}

function waypost() {
  const m=new VoxelModel().fill(-5,0,-4,5,3,4,iron).fill(-2,3,-2,2,37,2,steel);
  m.fill(-7,12,2,7,34,4,black).fill(-6,13,5,6,14,5,amber,lit);
  sign(m,'W1',0,25,5,amber);
  for(let i=0;i<4;i++) m.fill(2-i,20-i,5,2-i,20+i,5,cold,lit);
  m.fill(-4,20,5,4,20,5,cold,lit);
  return done(m,38);
}

function valve() {
  const m=new VoxelModel();
  m.fill(-6,0,-5,6,2,5,iron).fill(-3,2,-4,3,25,0,steel);
  m.fill(-5,21,1,5,26,2,black).fill(-4,22,3,4,25,3,red,lit);
  for(let x=-7;x<=7;x++) for(let y=-7;y<=7;y++) {
    const r=Math.hypot(x,y);
    if(r<7.8 && (r>5 || Math.abs(x)<1.5 || Math.abs(y)<1.5)) m.fill(x,y+11,1,x,y+11,4,crimson);
  }
  m.fill(-1,10,5,1,12,6,amber);
  const lamp=new VoxelModel().fill(-4,22,4,4,25,4,acid,lit);
  return done(m,27,{model:lamp,animate(part,_t,_seed,used){part.visible=!!used;}});
}

function hatch() {
  const m=new VoxelModel().fill(-7,0,-7,7,2,7,iron).fill(-6,3,-6,6,3,6,hazard)
    .fill(-4,4,-4,4,4,4,black).fill(-6,3,-7,6,13,-4,rubber);
  sign(m,'W1',0,7,-3,cyan);
  return done(m,14);
}

export const MERIDIAN_BUILDERS = {
  ...RINSE_ROW_BUILDERS,
  ...SPILL_BUILDERS,
  ...CLINIC_BUILDERS,
  rationScanner, tenement, uplinkTower, filterTower, rigShop:()=>shop(false), medBay:()=>shop(true),
  eelBar:()=>counter('EEL'), cupBar:()=>counter('CUP'), boltBar:()=>counter('BOLT'), magBike:bike, signalLamp:lamp, doseVend:()=>box(false),
  hotline:()=>box(true), effluent:drums, isolationGate:barrier, meridianPier:()=>counter('BUS'),
  meridianWorks:works, meridianValve:valve, meridianSign:waypost, meridianHatch:hatch,
};
