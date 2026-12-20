import { VOXEL_EMISSIVE as lit, VOXEL_GLASS as glass } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import { black, rubber, iron, steel, white, crimson, red, hot, violet, cyan, cold, acid, amber, done, sign, hazard, collar } from './siteParts.ts';

// Horizontal bearing and vertical dial faces share a one-voxel chamfer.
function dial(m:VoxelModel,x:number,y:number,z:number,r:number,colour:number,glow=false) {
  for (let u=-r;u<=r;u++) for(let v=-r;v<=r;v++) {
    const d=Math.hypot(u,v);
    if(d<r+0.55 && d>=r-1.35) m.set(x+u,y+v,z,colour,glow?lit:undefined);
  }
}

function clock() {
  const m=new VoxelModel();
  m.fill(-36,0,-16,36,4,16,black).fill(-32,5,-14,32,7,14,iron);
  for(const side of [-1,1]) {
    const x=side*30;
    m.fill(x-5,6,-7,x+5,57,5,iron).fill(x-3,9,6,x+3,55,6,rubber)
      .fill(x-1,12,7,x+1,53,7,violet,lit).fill(x-4,58,-5,x+4,61,5,steel);
    for(let y=14;y<58;y+=12) m.fill(x-6,y,-8,x+6,y+2,8,black).fill(x-4,y+1,9,x-2,y+1,9,hot,lit);
  }
  for(let x=-27;x<=27;x++) {
    const v=Math.floor(Math.sqrt(27*27-x*x));
    m.fill(x,40-v,-5,x,40+v,1,rubber);
  }
  dial(m,0,40,2,27,steel);
  dial(m,0,40,3,25,violet,true);
  dial(m,0,40,2,16,0x572578);
  for(let i=0;i<12;i++) for(let d=20;d<24;d++) {
    const x=Math.round(Math.cos(i*Math.PI/6)*d), y=Math.round(Math.sin(i*Math.PI/6)*d)+40;
    m.fill(x,y,3,x+1,y+1,4,i%3===0?hot:cold,lit);
  }
  m.fill(-2,38,5,2,42,7,white).fill(-23,6,13,23,20,15,black);
  sign(m,'03',-10,9,16,cold,2);
  sign(m,'14',10,9,16,cold,2);
  for(const y of [10,15]) m.fill(-1,y,16,0,y+1,16,hot,lit);
  const hand=new VoxelModel().fill(-1,-5,5,1,19,6,hot,lit);
  return done(m,68,{model:hand,animate(part,t){
    part.position.y=40/16;
    // Every tick tries and fails to cross midnight.
    part.rotation.z=0.22-0.22*(t%1);
  }});
}

function film() {
  const m=new VoxelModel().fill(-38,0,-12,38,4,12,iron).fill(-34,5,-8,34,40,6,rubber);
  m.fill(-35,36,-9,35,38,7,crimson).fill(-22,41,-4,22,49,7,black);
  sign(m,'NEGATIVE',0,43,8,hot);
  const reels=[-17,17].map(x=>{
    const reel=new VoxelModel();
    dial(m,x,22,7,14,steel);
    dial(reel,0,0,10,12,hot,true);
    dial(reel,0,0,11,4,white);
    for(let i=0;i<5;i++) for(let d=4;d<=11;d++){
      const a=i*2*Math.PI/5, u=Math.round(d*Math.sin(a)),v=Math.round(d*Math.cos(a));
      reel.fill(u-1,v-1,9,u+1,v+1,10,steel);
    }
    return {model:reel,animate(part:import('three').Object3D,t:number){
      part.position.set(x/16,22/16,0);
      part.rotation.z=t*(x<0?0.45:0.67);
    }};
  });
  return done(m,50,...reels);
}

function core() {
  const m=new VoxelModel().fill(-32,0,-32,32,2,32,iron);
  for(const y of [3,6,10,14,57,60,65,69]) collar(m,y===10 || y===65?30:27,y,3,y===14||y===57?amber:rubber,y===14||y===57);
  for(const x of [-23,23]) for(const z of [-23,23]) {
    m.fill(x-5,3,z-5,x+5,68,z+5,iron).fill(x-4,7,z+6,x+4,65,z+7,black);
    for(const y of [9,24,39,54]) {
      m.fill(x-3,y,z+8,x+3,y+9,z+8,hazard).fill(x-6,y+10,z-7,x+6,y+13,z+7,steel);
      m.fill(x-4,y+11,z+8,x+4,y+11,z+8,amber,lit);
    }
  }
  // Flux loops wind round a magnetically suspended, molten octahedron.
  for(let i=0;i<120;i++){
    const a=i*Math.PI/60, x=Math.round(30*Math.sin(a)), z=Math.round(30*Math.cos(a));
    const y=36+Math.round(15*Math.cos(a));
    m.fill(x-1,y-1,z-1,x+1,y+1,z+1,0xb44216).set(x,y+2,z,amber,lit);
  }
  const live=new VoxelModel();
  for(let x=-15;x<=15;x++) for(let z=-15;z<=15;z++){
    const r=16-Math.abs(x)-Math.abs(z);
    if(r>=0) live.fill(x,-r,z,x,r,z,r%5===0?0xffec8f:0xff5017,lit);
  }
  m.fill(-20,58,26,20,67,29,black);
  sign(m,'CORE-03',0,60,30,amber);
  return done(m,72,{model:live,animate(part,t){
    part.position.y=2.28+Math.sin(t)*0.12;
    part.rotation.y=t*0.6;
  }});
}

function tree() {
  const m=new VoxelModel();
  m.fill(-31,0,-31,31,3,31,rubber);
  for(const y of [4,6,10]) collar(m,32,y,2,y===10?acid:steel,y===10);
  for(let x=-30;x<=30;x++) for(let z=-30;z<=30;z++) {
    if(Math.hypot(x,z)<29) m.set(x,5,z,(x+z)%6===0?0x27bd94:0x155469);
  }
  const fruit=new VoxelModel();
  for(let i=0;i<12;i++) {
    const a=Math.PI*i/6;
    // Individual cable roots twist together, then branch into bundles of
    // suspended glass synapses with light travelling down the fibre.
    for(let y=5;y<59;y++){
      const r=y<21 ? 4+(21-y)*1.4 : y<34 ? 4 : 4+(y-34)*(i%3===0?0.55:1.02);
      const turn=a+Math.sin(y/12)*0.5;
      const x=Math.round(r*Math.cos(turn)),z=Math.round(r*Math.sin(turn));
      const v=y-Math.round(Math.max(y-34,0)*(i%4)*0.21);
      m.fill(x-1,v,z-1,x+1,v+1,z+1,i%2?0x186855:0x359282);
      if(y%5===0) m.set(x,v,z+2,acid,lit);
      if(y!==58) continue;
      for(let dx=-7;dx<=7;dx++) for(let dz=-7;dz<=7;dz++) {
        const d=Math.abs(dx)+Math.abs(dz);
        if(d>9) continue;
        const h=Math.floor((9-d)*0.76);
        m.fill(x+dx,v-h,z+dz,x+dx,v+h,z+dz,d>7?0x29c1a3:0x124957);
      }
      fruit.fill(x-2,v+4,z-2,x+2,v+8,z+2,i%3?acid:hot,lit);
      m.fill(x,v-17,z,x,v,z,0x6ae7b9).set(x,v-18,z,acid,lit);
    }
  }
  for(const s of [-1,1]) {
    m.fill(s*31,4,-14,s*32,61,-12,rubber).fill(s*31,10,-11,s*32,60,-11,acid,lit);
  }
  m.fill(-15,6,32,15,15,34,black);
  sign(m,'09-B',0,8,35,acid);
  return done(m,68,{model:fruit,animate(part,t){part.position.y=0.09*Math.sin(2*t);}});
}

function array() {
  const m=new VoxelModel().fill(-53,0,-16,53,4,16,rubber);
  const eyes=new VoxelModel(), screens=new VoxelModel(), covers=new VoxelModel();
  for(let column=-2;column<=2;column++) for(let row=0;row<3;row++){
    const x=column*21,y=15+row*17,z=column*column*2;
    m.fill(x-10,y-8,z-11,x+10,y+8,z+1,iron).fill(x-9,y-7,z+2,x+9,y+7,z+3,black);
    screens.fill(x-8,y-5,z+4,x+8,y+5,z+4,0x471129).set(x+7,y-6,z+4,red,lit);
    covers.fill(x-8,y-5,z+3,x+8,y+5,z+4,0x132130).set(x+7,y-6,z+4,acid,lit);
    if((column+row)%4===0){
      for(let j=-4;j<=4;j+=2) screens.fill(x-7,y+j,z+5,x+(j+6)%5,y+j,z+5,crimson);
      continue;
    }
    for(let i=-7;i<=7;i++) {
      const h=Math.floor(4-0.5*Math.abs(i));
      screens.fill(x+i,y-h,z+5,x+i,y+h,z+5,red,lit);
    }
    eyes.fill(x-1,y-3,z+6,x+1,y+3,z+6,black).set(x+1,y+2,z+7,cold,lit);
  }
  m.fill(-25,58,-4,25,67,4,black);
  sign(screens,'ON-AIR',0,60,5,red);
  sign(covers,'OFFLINE',0,60,5,acid);
  return done(m,68,
    {model:screens,animate(part,_t,_seed,used){part.visible=!used;}},
    {model:covers,animate(part,_t,_seed,used){part.visible=!!used;}},
    {model:eyes,animate(part,t,_seed,used){
      part.visible=!used;
      part.position.x=Math.round(2*Math.sin(t*1.4))/16;
    }},
  );
}

function pod(medical:boolean) {
  const w=medical?29:14;
  const m=new VoxelModel().fill(-w,0,-14,w,4,13,iron);
  m.fill(-w+1,5,-13,w-1,37,-10,white).fill(-w+2,5,-9,w-2,34,-8,black);
  for(const s of [-1,1]){
    m.fill(s*w,4,-10,s*(w-3),36,8,steel).fill(s*(w-1),9,9,s*(w-2),31,9,cyan,lit);
    for(const y of [6,17,29]) m.fill(s*w,y,9,s*(w-4),y+2,10,rubber);
  }
  if(medical) {
    m.fill(-12,4,-6,12,11,18,white).fill(-9,12,-5,9,12,15,0x548796);
    m.fill(-10,18,-7,10,22,-6,cyan,lit).fill(-2,11,-7,2,29,-6,cyan,lit);
    m.fill(-w,36,-13,w,47,10,iron).fill(-20,37,11,20,45,11,black);
    sign(m,'RECOVERY',0,39,12,cold);
  } else {
    m.fill(-4,8,-6,4,22,1,steel).fill(-3,23,-4,3,29,0,white);
    m.fill(-10,5,7,10,36,8,0x398ec2,glass);
    m.fill(-w,36,-13,w,39,10,rubber).fill(-7,38,11,7,38,11,cyan,lit);
  }
  return done(m,medical?48:40);
}

function fan() {
  const m=new VoxelModel().fill(-22,0,-10,22,5,12,iron).fill(-20,6,-8,20,43,1,steel);
  m.fill(-19,6,2,19,42,2,black).fill(-19,3,13,19,5,13,hazard);
  dial(m,0,24,3,18,steel);
  dial(m,0,24,4,16,amber,true);
  const blades=new VoxelModel().fill(-3,-3,6,3,3,9,iron);
  for(let i=0;i<10;i++) for(let j=4;j<=14;j++){
    const a=Math.PI*i/5+0.03*j,x=Math.round(j*Math.sin(a)), y=Math.round(j*Math.cos(a));
    blades.fill(x-1,y-1,5,x+1,y+1,6,steel);
  }
  return done(m,44,{model:blades,animate(part,t){part.position.y=1.5;part.rotation.z=t*0.9;}});
}

function terminal(type:'desk'|'sign'|'shop'|'meds') {
  const shop=type==='shop', med=type==='meds', desk=type==='desk';
  const r=shop?22:desk?15:7, h=shop?42:desk?21:med?25:30;
  const c=shop?hot:med?acid:desk?cyan:amber;
  const m=new VoxelModel().fill(-r,0,-6,r,3,6,black)
    .fill(-r+1,4,-6,r-1,h-11,3,iron).fill(-r,h-10,-6,r,h,3,rubber);
  m.fill(-r+1,h-9,4,r-1,h-1,4,black).fill(-r,h,4,r,h,4,c,lit);
  if (type==='sign') {
    m.fill(-6,h-16,-5,6,h-10,3,rubber);
    sign(m,'MAP',0,h-7,5,c);
    m.fill(-4,h-13,4,4,h-13,4,cyan,lit);
    for(let i=-2;i<=2;i++) m.set(4-Math.abs(i),h-13+i,4,cyan,lit);
  } else if(med) {
    m.fill(-3,h-6,5,3,h-4,5,acid,lit).fill(-1,h-8,5,1,h-2,5,acid,lit);
    m.fill(-4,8,4,4,11,5,black);
  } else {
    m.fill(-r,10,3,r,12,7,steel).fill(-r,10,8,r,10,8,c,lit);
    if(shop) {
      sign(m,'SUPPLIES',0,h-7,5,c);
      m.fill(-r+1,13,4,r-1,30,4,rubber);
      for(const y of [13,21]) for(let i=0;i<8;i++) {
        const x=-19+i*5;
        m.fill(x,y,5,x+2,y+5,6,[amber,steel,white,crimson][(i+y)%4]!)
          .fill(x,y+2,7,x+2,y+2,7,i%3===0?cyan:white);
      }
      m.fill(-r,29,4,r,30,9,iron).fill(-r,29,10,r,29,10,hot,lit);
    } else {
      for(let i=0;i<4;i++) m.fill(-11,14+i*2,5,9-i*4,14+i*2,5,i===0?cyan:steel,i===0?lit:undefined);
      m.fill(-7,13,6,3,13,7,black).fill(8,13,5,10,17,7,white);
    }
  }
  return done(m,h+1);
}

function growth(fibre:boolean) {
  const m=new VoxelModel().fill(-7,0,-7,7,4,7,iron).fill(-6,5,-6,6,5,6,black);
  for(let i=0;i<9;i++){
    const x=i%3*4-4,z=Math.floor(i/3)*4-4,h=9+i*7%13;
    m.fill(x,6,z,x+1,h,z+1,0x227564).fill(x-1,h,z-1,x+1,h+2,z+1,fibre?amber:acid,lit);
    if(!fibre) m.fill(x-1,h-4,z,x+2,h-2,z+1,0x39a488);
  }
  if(fibre) m.fill(-5,3,8,5,3,8,amber,lit);
  return done(m,24);
}

function machine(type:'shaft'|'spool'|'tape'|'leak') {
  const m=new VoxelModel().fill(-7,0,-7,7,4,7,rubber);
  const c=type==='shaft'?amber:type==='leak'?cyan:type==='tape'?hot:0xeb6227;
  const r=type==='shaft'?5:3;
  m.fill(-6,4,-5,6,13+r,0,iron).fill(-6,6,1,6,12+r,2,black);
  if(type==='spool') {
    for(let y=5;y<=17;y++) collar(m,6,y,1,y%2?c:0x873527);
    m.fill(-7,18,-7,7,19,7,iron);
  } else if(type==='leak') {
    for(let i=-1;i<=1;i++){
      m.fill(i*4-1,5,4,i*4+1,12,6,0x135486);
      m.fill(i*4,10,7,i*4,21-i*5,7,c,lit);
    }
  } else {
    for(const x of type==='shaft'?[0]:[-3,3]) dial(m,x,11,3,r,c,true);
    m.fill(-7,4,6,7,5,7,hazard);
    if(type==='shaft') m.fill(-2,12,4,2,20,6,steel).fill(-5,21,3,5,23,7,iron);
  }
  return done(m,type==='leak'?27:type==='shaft'?24:type==='spool'?20:17);
}

function cache() {
  const m=new VoxelModel().fill(-7,0,-6,7,9,6,iron).fill(-7,9,-6,7,11,6,hazard);
  m.fill(-4,4,7,4,9,7,black);
  const lamp=new VoxelModel().fill(-2,6,8,2,7,8,amber,lit);
  return done(m,12,{model:lamp,animate(part,_t,_seed,used){part.visible=!used;}});
}

function freight(north:boolean) {
  const m=new VoxelModel().fill(-31,0,-15,31,3,15,black)
    .fill(-29,4,-13,29,41,10,iron).fill(-30,40,-14,30,43,12,rubber);
  m.fill(-28,4,11,28,34,11,steel).fill(-28,14,12,28,19,12,0x552395);
  m.fill(-14,4,12,14,33,13,black);
  for(const s of [-1,1]) {
    m.fill(s*15,4,12,s*17,32,13,violet,lit);
    m.fill(s*20,20,12,s*26,28,13,black).fill(s*21,21,14,s*25,27,14,0x3c8797);
    m.fill(s*1,4,14,s*12,31,14,steel).fill(s*1,5,15,s*11,30,15,rubber)
      .fill(s*3,17,16,s*10,26,16,cyan,lit).fill(s*3,6,16,s*10,10,16,hazard);
    m.fill(s*22,6,12,s*25,8,13,hot,lit);
    m.fill(s*18,44,-10,s*26,47,8,steel);
    for(let z=-9;z<=7;z+=3) m.fill(s*19,48,z,s*25,48,z+1,black);
  }
  m.fill(-25,34,11,25,42,14,black);
  sign(m,north?'CONCOURSE':'BROADCAST',0,36,15,cold);
  m.fill(-14,2,16,14,3,19,steel);
  return done(m,49);
}

export const FACILITY_BUILDERS = {
  site09Northbound:()=>freight(true), site09Southbound:()=>freight(false),
  site09Clock:clock, site09Film:film, site09Core:core, site09Tree:tree, site09Array:array,
  site09Pod:()=>pod(false), site09Cradle:()=>pod(true), site09Fan:fan, site09Cache:cache,
  site09Desk:()=>terminal('desk'), site09Sign:()=>terminal('sign'),
  site09Market:()=>terminal('shop'), site09Pickup:()=>terminal('meds'),
  site09Bud:()=>growth(false), site09Fibre:()=>growth(true), site09Tape:()=>machine('tape'),
  site09Spool:()=>machine('spool'), site09Shaft:()=>machine('shaft'), site09Leak:()=>machine('leak'),
};
