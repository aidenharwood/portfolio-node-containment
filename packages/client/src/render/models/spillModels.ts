import { VoxelModel } from '../voxel/voxelModel.ts';
import { VOXEL_EMISSIVE as lit } from '../voxel/voxelKinds.ts';
import { MODEL_VOXEL_SIZE as unit } from '../world/worldScale.ts';
import { black, rubber, iron, steel, white, red, hot, acid, amber, cold, done, sign } from './siteParts.ts';

const purple=0xb16aff, plum=0x422859, oxide=0x98412c, mint=0x39ff98, jade=0x176463;

// Two depths of converted passenger carriage. The straps, air conditioners
// and improvised balconies leave just enough space for another bed.
function bunks(high:boolean) {
  const m=new VoxelModel(), w=high?43:35, d=high?23:15;
  const rows=high?5:3, accent=high?amber:purple, shell=high?oxide:jade;
  for(let row=0;row<rows;row++) {
    const y=row*16, shift=row%2?2:-2;
    m.fill(-w,y,-d,w,y+2,d+4,iron);
    for(const side of [-1,1]) {
      m.fill(shift-w,y+2,side*d,shift+w,y+15,side*d,row%2?shell:steel);
      m.fill(shift+side*w,y+2,-d,shift+side*w,y+15,d,iron);
      for(let z=4-d;z<d-4;z+=7) m.fill(shift+side*w,y+5,z,shift+side*w,y+11,z+3,black);
      // Lit and occupied pods on both sides of the block.
      for(let x=shift-w+3,i=0;x<shift+w-12;x+=15,i++){
        const draw=(l:number,b:number,r:number,t:number,c:number,litUp=false)=>
          m.fill(x+l,y+b,(d+1)*side,x+r,y+t,(d+1)*side,c,litUp?lit:undefined);
        draw(0,3,12,13,rubber);
        draw(1,4,11,11,black);
        if((i+row*2)%4!==1) {
          draw(2,5,10,10,(i+row)%3?accent:hot,true);
          draw(2,5,4,9,plum);
          draw(6,5,10,7,iron);
          draw(5,6,5,11,rubber);
        } else {
          for(let h=5;h<11;h+=2) draw(2,h,10,h,steel);
        }
        draw(9,12,10,12,acid,true);
      }
    }
    // Copper pipes and balcony rails, with the occasional drying towel.
    for(const x of [-w+2, w-2]) m.fill(x,y,d+3,x+1,y+16,d+4,oxide);
    m.fill(-w,y+6,d+5,w,y+6,d+5,rubber);
    for(let x=-w;x<=w;x+=12) m.fill(x,y,d+5,x,y+6,d+5,steel);
    const cloth=row%2?-21:8;
    m.fill(cloth,y+1,d+6,cloth+7,y+6,d+6,row%2?white:0xe84a6d);
    m.fill(cloth,y+2,d+6,cloth+7,y+2,d+6,jade);
  }
  const top=rows*16;
  m.fill(-w-3,top,-d-2,w+3,top+2,d+2,rubber);
  for(let x=-w;x<w;x+=6) m.fill(x,top+3,-d,x+2,top+3,d,iron);
  m.fill(-22,top+3,-10,-4,top+12,6,steel);
  for(let x=-20;x<-5;x+=3) m.fill(x,top+13,-9,x+1,top+13,5,black);
  m.fill(16,top+3,-5,17,top+24,-4,iron).fill(15,top+24,-6,18,top+26,-3,red,lit);
  for(let y=top+15;y<top+24;y+=4) m.fill(10,y,-5,23,y,-4,steel);
  return done(m,top+27);
}

function booth(label:string, color:number, paint:number) {
  const m=new VoxelModel();
  m.fill(-23,0,-14,22,3,14,rubber).fill(-22,4,-14,21,31,-8,paint);
  m.fill(-22,4,-6,21,11,13,paint).fill(-23,11,-7,22,13,15,steel);
  m.fill(-21,6,14,20,8,14,black).fill(-20,7,15,-6,7,15,color,lit);
  for(const x of [-21,19]) m.fill(x,13,-7,x+2,31,9,iron).fill(x,17,10,x+2,28,10,color,lit);
  for(let x=-15;x<=15;x+=6) {
    m.fill(x,14,4,x+3,18,9,rubber).fill(x+1,16,10,x+2,17,10,color,lit);
    m.fill(x,20,-7,x+2,24,-4,white).fill(x,22,-3,x+2,23,-3,color,lit);
  }
  m.fill(-23,30,-15,22,33,13,paint).fill(-22,30,14,21,31,14,color,lit);
  m.fill(-19,33,-5,19,46,1,black);
  sign(m,label,0,35,2,color,2);
  // The steriliser carriage sweeps over the sample tray.
  const arm=new VoxelModel().fill(-2,26,5,2,30,10,steel).fill(-3,24,4,3,26,11,white)
    .fill(-2,21,9,-2,23,10,black).fill(2,21,9,2,23,10,black).fill(-1,23,8,1,23,9,color,lit);
  return done(m,47,{model:arm,animate(part,t,seed){
    part.position.x=unit*12*Math.sin(t+seed);
    part.position.y=-unit*1.8*Math.cos(2*(t+seed));
  }});
}

function post(label:string,color:number) {
  const m=new VoxelModel();
  m.fill(-6,0,-5,6,3,5,iron).fill(-3,3,-3,3,24,3,rubber);
  m.fill(-2,5,4,2,17,4,color,lit).fill(-6,19,-5,6,28,5,black);
  if(label) sign(m,label,0,21,6,color);
  else m.fill(-5,21,-5,5,26,5,color,lit);
  return done(m,29);
}

function clinic() {
  const m=new VoxelModel();
  // Splayed wings flank a recessed biometric lift.
  m.fill(-61,0,-37,61,5,37,rubber).fill(-60,5,-35,60,48,10,plum);
  m.fill(-21,6,10,21,39,24,iron).fill(-17,6,25,17,36,26,black);
  for(const s of [-1,1]){
    const x=s*41;
    m.fill(x-19,5,-36,x+19,56,30,white).fill(x-17,12,31,x+17,50,32,jade);
    for(let y=15;y<50;y+=8) {
      m.fill(x-15,y,33,x+15,y+4,34,rubber).fill(x-13,y+1,35,x+12,y+2,35,acid,lit);
      m.fill(x-6,y,35,x-4,y+3,35,iron);
    }
    m.fill(x-21,55,-37,x+21,59,36,rubber).fill(x-20,57,36,x+20,58,36,purple,lit);
    for(let z=-24;z<=16;z+=10) m.fill(x-12,60,z,x+12,61,z+5,steel);
    m.fill(s*15,6,28,s*15,36,33,purple,lit);
    m.fill(s*2,6,27,s*2,36,27,steel);
  }
  m.fill(-29,38,12,29,60,36,black).fill(-28,38,37,28,39,37,red,lit);
  sign(m,'C4',0,42,37,cold,3);
  m.fill(-40,61,-9,40,76,1,rubber);
  sign(m,'SLEEP',0,64,2,purple,2);
  // A scanning iris watches the pavement over the billboard.
  for(let x=-24;x<=24;x++){
    const h=Math.round(12*(1-(x/24)**2));
    m.fill(x,90-h,-3,x,90+h,0,black).fill(x,90+h,1,x,92+h,2,acid,lit).fill(x,88-h,1,x,90-h,2,acid,lit);
  }
  const iris=new VoxelModel();
  for(let x=-7;x<=7;x++) for(let y=-7;y<=7;y++){
    const r=Math.hypot(x,y);
    if(r<7.5) iris.fill(x,y,3,x,y,4,r<3?black:hot,r<3?undefined:lit);
  }
  return done(m,105,{model:iris,animate(part,t){part.position.set(unit*9*Math.sin(t*0.8),90*unit,0);}});
}

export const SPILL_BUILDERS = {
  hotBunks:()=>bunks(true), podCourt:()=>bunks(false), sleepClinic:clinic,
  pinBooth:()=>booth('PIN',hot,oxide), loopBooth:()=>booth('LOOP',mint,jade), nightBooth:()=>booth('MED',purple,plum),
  spillSign:()=>post('04',purple), spillLight:()=>post('',mint), rentClock:()=>post('08',amber),
};
