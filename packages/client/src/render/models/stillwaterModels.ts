import { noise3 } from '../voxel/palette.ts';
import { VOXEL_EMISSIVE as lit, VOXEL_GLASS as glass } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import type { AnimatedPart, ObjectModelParts } from './objectModels.ts';
import { black, rubber, iron, steel, white, crimson, red, hot, violet, cyan, cold, acid, amber, done, sign, hazard, collar } from './siteParts.ts';

// Each half carries three letters. Keep the clock on the individual mesh
// so two players can see a different seal state in the same room.
function maglock(side: -1 | 1): AnimatedPart {
  const m = new VoxelModel();
  const x = (n:number) => side === 1 ? n : -n-1;
  m.fill(x(0),23,23,x(23),36,25,iron).fill(x(0),25,26,x(23),34,26,black);
  for (const y of [23,35]) m.fill(x(0),y,27,x(23),y+1,27,hazard);
  m.fill(x(17),26,27,x(21),33,28,steel).fill(x(18),27,29,x(20),32,29,black)
    .fill(x(19),28,30,x(19),31,30,acid,lit);
  sign(m,side < 0 ? 'SEA' : 'LED',x(6),27,27,acid);
  return { model:m, animate(part,t,_seed,used) {
    part.visible = !!used;
    if (!used) { part.userData.closing = t; return; }
    const elapsed = t - (part.userData.closing ?? -1);
    const remaining = Math.max(0, 1 - elapsed / 0.65);
    part.position.x = side * 1.28 * remaining * remaining;
  }};
}

function vault():ObjectModelParts {
  const m=new VoxelModel();
  // Pressure vessel, independent locking rings, rear inspection lamp.
  m.fill(-38,0,-28,37,2,27,rubber).fill(-34,3,-24,33,5,23,iron);
  m.fill(-25,6,-24,25,71,-23,black);
  for(let x=-21;x<=21;x+=3) m.fill(x,10,-22,x+1,64,-22,x%2 ? crimson : red,x%2 ? undefined : lit);
  for(const y of [6,9,12,63,66,69]) collar(m, y%2 ? 26 : 24,y,3, y===12 || y===63 ? red : y%2 ? iron : rubber, y===12 || y===63);
  for(let x=-22;x<=22;x++) {
    const z=Math.min(22,31-Math.abs(x));
    m.fill(x,15,z,x,62,z,0xa62753,glass);
    m.fill(x,71,-z,x,72,z,iron);
    if(x===-22 || x===22) m.fill(x,15,-z,x,62,z,0xa62753,glass);
    if (Math.abs(x)===10 || Math.abs(x)===20) m.fill(x,17,z+1,x,59,z+1,0xf095aa,glass);
  }
  for(let z=-21;z<=10;z+=4) m.fill(-18,73,z,18,73,z,rubber);
  for(const s of [-1,1]) {
    const x=31*s;
    m.fill(x-5,2,-9,x+5,73,9,rubber).fill(x-4,9,10,x+4,68,11,steel);
    m.fill(x-2,10,12,x+2,66,13,black).fill(x-1,13,14,x+1,60,14,red,lit);
    for (const y of [6,17,30,43,56,66]) {
      m.fill(x-7,y,-12,x+7,y+3,15,iron).fill(x-6,y+1,16,x+6,y+2,16,black);
      m.fill(x-5,y+1,17,x-3,y+2,17,amber,lit);
    }
    m.fill(x-2,70,-4,x+2,80,0,steel).fill(x-3,80,-5,x+3,82,1,rubber).fill(x-1,83,-3,x+1,85,-1,red,lit);
    for(const offset of [-3,3]) {
      for(let t=0;t<=28;t++) {
        const u=s*(t+2), y=75+Math.round(7*Math.sin(t*Math.PI/28));
        m.fill(u,y,-10+offset,u+1,y+2,-8+offset,offset<0 ? crimson : black);
      }
    }
    for(const y of [22,49]) {
      m.fill(s*23,y,9,s*31,y+2,13,iron);
      m.fill(s*19,y-2,13,s*23,y+3,15,rubber);
    }
    m.fill(20*s,2,23,32*s,7,25,hazard);
  }
  // Biometric seal on the front and a backlit warning panel above the glass.
  m.fill(-29,65,21,29,81,25,black).fill(-28,66,26,28,80,26,crimson);
  m.fill(-27,67,27,27,79,27,black);
  sign(m,'TANK-W1',0,68,28,0xffdee7,2);
  m.fill(-12,4,26,12,12,28,black);
  sign(m,'LOCK',0,6,29,red);
  m.fill(-11,2,28,11,3,30,hazard);
  // Only the operative who captured the echo can see it in the vessel.
  const echo=new VoxelModel();
  for(let x=-16;x<=16;x++) for(let y=-16;y<=16;y++) {
    const d=Math.hypot(x,y);
    if(d>=14 && d<16) echo.set(x,42+y,0,cyan,lit);
    if(Math.abs(y)+Math.abs(x)*0.65<9) echo.fill(x,42+y,2,x,42+y,4,d<4?black:d<7?hot:white,lit);
  }
  return done(m,86,{
    model:echo, animate(part,t,_seed,used) {
      part.visible=!!used;
      part.position.set(0,0.13*Math.sin(1.8*t),0.47);
      part.rotation.y=0.15*Math.sin(t*0.79);
    },
  }, maglock(-1), maglock(1));
}

function lift():ObjectModelParts {
  const m=new VoxelModel();
  const r=31, d=14, c=amber;
  m.fill(-r,0,-d,r,54,-d+2,iron).fill(-r,0,-d,r,3,d,rubber);
  for(const s of [-1,1]) {
    m.fill(s*r,0,-d,s*(r-3),51,d,rubber).fill(s*r,4,d,s*(r-5),45,d+1,steel);
    m.fill(s*(r-2),8,d+2,s*(r-3),37,d+2,c,lit);
    for(const y of [5,16,35]) m.fill(s*r,y,d+1,s*(r-6),y+2,d+3,black);
  }
  m.fill(-r,40,-d,r,43,d,black).fill(-r,44,-d,r,45,d,steel);
  m.fill(-r,44,d,r,59,d+3,rubber).fill(-r,42,d+1,r,43,d+3,c,lit);
  sign(m,'EXIT',0,47,d+4,c,2);
  for(let x=-r+3;x<r-3;x+=8) m.fill(x,46,-d,x+4,48,d-2,iron);
  m.fill(-24,4,7,24,39,9,steel);
  for(let x=-23;x<=23;x+=4) m.fill(x,5,10,x+1,37,10,iron);
  m.fill(-1,4,10,1,39,11,black).fill(-21,8,11,21,12,12,hazard);
  m.fill(-9,21,11,9,33,12,black);
  sign(m,'UP',0,23,13,amber,2);
  return done(m,60);
}

function rack(seed:number):ObjectModelParts {
  const h=54+seed%4*9;
  const m=new VoxelModel().fill(-7,0,-7,7,h,6,iron).fill(-6,3,7,6,h-3,7,black);
  for(let y=4;y<h-8;y+=5) {
    m.fill(-5,y,8,5,y+3,8,rubber);
    for(let x=-4;x<5;x+=2) m.set(x,y+1,9,noise3(x,y,seed)<0.4?red:cyan,lit);
  }
  m.fill(-6,h-4,7,6,h-2,7,cyan,lit);
  for(const x of [-6,5]) m.fill(x,h,-5,x+1,h+8,3,steel);
  return done(m,h+9);
}

function pylon():ObjectModelParts {
  const m=new VoxelModel().fill(-6,0,-6,5,4,5,black).fill(-4,4,-4,3,36,3,iron);
  for(const y of [7,26,35]) m.fill(-5,y,-5,4,y+2,4,y===7?hazard:black);
  m.fill(-2,11,4,1,24,4,red,lit).fill(-3,38,-3,2,43,2,red,lit).fill(-4,44,-4,3,45,3,black);
  m.fill(-1,46,-1,0,56,0,steel).set(0,57,0,red,lit);
  return done(m,58);
}

function bench(id:'press'|'furnace'|'synth'|'oven'|'locker'|'orders'):ObjectModelParts {
  const m=new VoxelModel().fill(-7,0,-6,6,12,5,iron).fill(-8,0,-7,7,2,6,black);
  m.fill(-6,4,6,5,10,6,black).fill(-5,6,7,4,6,7,steel).fill(-8,12,-7,7,14,6,rubber);
  if (id==='orders' || id==='locker') {
    const isLocker=id==='locker';
    m.fill(-8,2,-6,7,30,5,rubber).fill(-7,4,6,6,29,6,steel);
    m.fill(-6,5,7,5,28,7,isLocker?iron:black);
    if (isLocker) {
      m.fill(-1,5,8,0,28,8,black).fill(-5,20,8,4,22,8,cyan,lit);
      m.fill(2,12,8,4,15,8,cold,lit);
    } else {
      for(let y=9;y<20;y+=3) m.fill(-5,y,8,y%4+1,y,8,cyan,lit);
      sign(m,'JOB',0,22,8,amber);
    }
    return done(m,31);
  }
  if(id==='press') {
    m.fill(-6,14,-5,-3,26,3,steel).fill(-6,23,-5,6,26,3,iron);
    m.fill(0,20,-2,3,23,1,steel).fill(-2,19,-4,5,20,4,hazard).fill(-1,15,-4,4,15,3,cyan,lit);
    return done(m,27);
  }
  if(id==='synth') {
    for(const x of [-4,3]) m.fill(x-2,15,-3,x+2,24,2,x>0?violet:acid,lit).fill(x-2,24,-3,x+2,26,2,steel);
    m.fill(-4,26,-1,3,27,0,black).fill(-6,6,7,-1,7,7,acid,lit);
    return done(m,28);
  }
  const furnace=id==='furnace';
  m.fill(-7,14,-5,6,22,5,steel).fill(-6,15,6,5,21,6,black).fill(-5,16,7,4,20,7,furnace?red:amber,lit);
  for(let x=-4;x<=4;x+=3) m.fill(x,15,8,x,21,8,iron);
  if (furnace) m.fill(-6,23,-4,5,24,4,hazard).fill(2,25,-5,5,30,-1,black);
  return done(m,furnace?31:23);
}

function tray(id:'culture'|'drone'|'residue') {
  const m=new VoxelModel().fill(-7,0,-6,6,3,5,black).fill(-6,4,-5,5,4,4,steel);
  if (id==='culture') {
    for(const x of [-6,5]) m.fill(x,4,-5,x,16,-4,iron);
    m.fill(-7,16,-5,6,17,2,black).fill(-5,15,-3,4,15,1,violet,lit);
    for(let x=-5;x<6;x+=4) for(let z=-4;z<5;z+=4) m.fill(x,5,z,x+2,8,z+1,0x229462).set(x+1,9,z+1,acid,lit);
    return done(m,18);
  }
  if (id==='drone') {
    m.fill(-5,4,-4,3,9,3,white).fill(-5,7,4,3,8,4,black).fill(-3,8,5,-1,8,5,red,lit);
    m.fill(4,6,-4,6,12,-2,iron).fill(-2,10,-4,0,15,-4,crimson);
    return done(m,16);
  }
  const noise=new VoxelModel();
  for(let i=0;i<21;i++) {
    const x=Math.floor(noise3(i,1,4)*10)-5;
    const y=Math.floor(noise3(i,2,4)*15)+6;
    noise.fill(x,y,i%6-3,x+2,y,i%6-3,i%2 ? hot : violet,lit);
  }
  m.fill(-5,5,-4,4,5,4,violet,lit);
  return done(m,22,{model:noise,animate(part,t){part.position.y=Math.sin(t*2)*0.09;part.rotation.y=t;}});
}

export const STILLWATER_BUILDERS = {
  stillwaterVault:vault, stillwaterLift:lift, stillwaterRack:rack, stillwaterPylon:pylon,
  stillwaterPress:()=>bench('press'), stillwaterFurnace:()=>bench('furnace'), stillwaterSynth:()=>bench('synth'),
  stillwaterOrders:()=>bench('orders'), stillwaterLocker:()=>bench('locker'), stillwaterOven:()=>bench('oven'),
  stillwaterDrone:()=>tray('drone'), stillwaterCulture:()=>tray('culture'), stillwaterResidue:()=>tray('residue'),
  stillwaterCase:()=>done(new VoxelModel().fill(-7,0,-6,6,10,5,iron).fill(-7,7,-6,6,8,5,black)
    .fill(-5,0,-7,-3,10,6,rubber).fill(2,0,-7,4,10,6,rubber).fill(-2,6,6,1,7,6,amber,lit),11),
  stillwaterStrip:()=>done(new VoxelModel().fill(-6,0,-3,5,6,2,rubber).fill(-5,4,-4,4,5,3,cyan,lit)
    .fill(-6,7,-3,5,7,2,steel),8),
};
