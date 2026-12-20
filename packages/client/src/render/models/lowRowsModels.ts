import { VOXEL_EMISSIVE as lit } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import { amber, black, cold, crimson, done, hot, iron, red, rubber, sign, steel, white } from './siteParts.ts';

const wood = 0x824231, grain = 0xb96b42, teal = 0x196569, mint = 0x55ffb9;

function kitchen() {
  const m = new VoxelModel();
  m.fill(-46,0,-21,45,2,20,black).fill(-44,3,-20,43,5,19,wood);
  m.fill(-43,6,-19,42,35,-16,teal).fill(-40,9,-15,39,31,-15,iron);
  for (const x of [-43,38]) {
    m.fill(x,6,-18,x+4,35,16,wood).fill(x+1,6,17,x+3,35,17,crimson);
    m.fill(x+1,9,18,x+3,30,18,hot,lit);
  }
  // The grill, bowls and takeaway counter are visible from the street.
  for (const y of [13,23]) {
    m.fill(-36,y,-14,36,y+1,-9,wood);
    for (let x=-34; x<32; x+=8) {
      m.fill(x,y+2,-12,x+3,y+4,-10,x%3 ? white : mint);
      m.fill(x-1,y+5,-12,x+4,y+5,-9,cold,lit);
    }
  }
  m.fill(-37,6,6,36,14,18,teal).fill(-39,15,4,38,16,21,grain);
  for (let x=-36; x<=32; x+=6) m.fill(x,6,19,x+2,14,19,wood);
  m.fill(-22,11,20,21,12,20,mint,lit);
  for (const x of [-25,17]) {
    m.fill(x-6,17,6,x+6,18,18,black).fill(x-5,19,7,x+5,19,17,amber,lit);
    m.fill(x-5,20,7,x+5,25,17,steel).fill(x-6,26,6,x+6,26,18,iron);
    m.fill(x-4,26,8,x+4,26,16,amber,lit);
  }
  for (let i=0;i<5;i++) {
    const x=-12+i*4;
    m.fill(x,17,13,x+2,18,16,white).fill(x-1,19,12,x+3,19,17,crimson);
  }
  m.fill(-47,35,-23,46,38,21,black);
  for (let x=-45;x<=38;x+=9) {
    m.fill(x,30,17,x+7,36,19,x%2===0 ? crimson : teal);
    m.fill(x,30,20,x+7,30,20,amber,lit);
    m.fill(x,39,-21,x+1,39,21,steel);
  }
  for (const x of [-38,36]) {
    m.fill(x-4,39,-5,x+4,54,4,iron).fill(x-3,41,5,x+3,49,5,amber,lit);
    m.fill(x-5,55,-5,x+5,56,4,steel);
  }
  m.fill(-34,38,9,33,54,13,teal).fill(-32,39,14,31,53,14,black);
  sign(m,'BENT',-16,42,15,amber,2);
  sign(m,'EEL',20,42,15,amber,2);
  // A bent neon tube snakes along the roof. The tail tapers into the chimney.
  for (let x=-34;x<30;x++) {
    const y=63+Math.round(5*Math.sin((x+8)*0.13));
    const r=x<-14 ? 1 : 2;
    m.fill(x,y-r-1,8,x,y+r+1,11,rubber).fill(x,y-r,12,x,y+r,13,mint,lit);
    if (x%9===0) m.fill(x,40,8,x+1,y,9,iron);
  }
  m.fill(24,54,9,37,62,14,mint,lit).fill(37,55,9,40,60,14,mint,lit);
  m.fill(30,59,15,32,61,15,black).fill(34,56,15,40,56,15,black);
  const steam = new VoxelModel();
  for (const x of [-25,17]) for (let i=0;i<3;i++) {
    const a=x+(i%2 ? 1 : -2);
    steam.fill(a,27+i*3,13,a+1,28+i*3,14,white);
  }
  return done(m,72,{model:steam,animate(part,time){
    part.position.y = (time % 1.6)*0.12;
    part.position.x = Math.sin(4*time)*0.05;
  }});
}

function table(lamps: number) {
  const m = new VoxelModel();
  for (const x of [-18,16]) {
    m.fill(x,0,-13,x+2,29,-11,wood).fill(x,0,3,x+2,9,5,black);
    m.fill(x,0,11,x+2,5,13,black);
  }
  m.fill(-22,9,-7,21,11,6,wood).fill(-21,6,9,20,7,14,grain);
  for (let z=-7;z<7;z+=5) m.fill(-22,12,z,21,12,z+3,grain);
  m.fill(-22,29,-14,21,30,-10,black);
  for (const x of [-12,12]) {
    const on = lamps > (x < 0 ? 0 : 1);
    m.fill(x-1,26,-12,x+1,28,-11,iron);
    m.fill(x-3,16,-15,x+3,26,-9,black);
    m.fill(x-4,17,-15,x+4,25,-8,on ? amber : iron,on ? lit : undefined);
    m.fill(x-2,20,-7,x+2,23,-7,on ? cold : rubber,on ? lit : undefined);
    m.fill(x-3,14,-13,x+3,15,-10,crimson);
  }
  m.fill(-4,13,-4,3,13,3,teal).fill(-5,14,-5,4,15,4,white).fill(-4,15,-4,3,15,3,rubber);
  if (lamps!==1) return done(m,31);
  const bones = new VoxelModel().fill(-6,16,-1,6,16,0,cold,lit);
  for (let x=-4;x<=4;x+=3) bones.fill(x,16,-3,x,16,2,cold,lit);
  return done(m,31,{model:bones,animate(part,_time,_seed,used){part.visible=!!used;}});
}

function punt() {
  const m = new VoxelModel();
  for (let x=-31;x<=30;x++) {
    const width=12-Math.max(0,Math.abs(x)-20);
    m.fill(x,0,-width,x,2,width,black).fill(x,3,-width,x,3,width,wood);
    for (const side of [-1,1]) {
      const z=side*width;
      m.fill(x,3,z,x,8,z,teal).set(x,7,z,mint,lit).set(x,9,z,grain);
    }
  }
  for (const x of [-18,-6,6,17]) m.fill(x-1,7,-11,x+2,8,11,grain);
  m.fill(-8,4,-11,-7,26,-10,steel).fill(8,4,-11,9,26,-10,steel);
  m.fill(-11,26,-14,12,28,12,teal).fill(-10,18,10,11,26,13,black);
  sign(m,'FERRY',1,20,14,mint);
  m.fill(-25,4,0,-24,19,1,wood).fill(-27,13,-2,-22,18,3,amber,lit);
  m.fill(2,9,5,24,10,6,wood).fill(22,9,3,28,10,8,steel);
  return done(m,29);
}

function laundry() {
  const m = new VoxelModel();
  for (const x of [-30,28]) m.fill(x,0,-1,x+1,31,0,iron);
  for (let x=-29;x<29;x++) m.set(x,25+Math.floor(x*x/150),0,black);
  for (const [x,colour] of [[-23,teal],[-11,crimson],[5,white],[17,0x7d5196]] as const) {
    const y=25+Math.floor(x*x/150);
    m.fill(x-4,y-5,0,x+4,y,0,colour).fill(x-2,y-12,0,x+2,y,1,colour);
    m.fill(x-2,y-9,2,x+2,y-8,2,grain).fill(x,y,0,x+1,y+2,1,amber);
  }
  return done(m,32);
}

function meter() {
  const m = new VoxelModel().fill(-5,0,-5,5,2,5,black).fill(-2,3,-2,2,15,2,steel);
  m.fill(-7,13,-5,7,34,5,crimson).fill(-6,15,6,6,33,6,rubber);
  sign(m,'0',0,21,7,amber,2);
  m.fill(-5,17,7,5,17,7,red,lit).fill(-3,11,7,2,16,7,white);
  return done(m,35);
}

export const LOW_ROWS_BUILDERS = {
  rowsEel:kitchen, rowsPunt:punt, rowsMeter:meter, rowsLaundry:laundry,
  rowsDark:()=>table(0), rowsSingle:()=>table(1), rowsTwin:()=>table(2),
};
