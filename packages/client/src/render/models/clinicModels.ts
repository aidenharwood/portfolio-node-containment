import { VoxelModel } from '../voxel/voxelModel.ts';
import { VOXEL_EMISSIVE as lit } from '../voxel/voxelKinds.ts';
import { MODEL_VOXEL_SIZE as unit } from '../world/worldScale.ts';
import { acid, amber, black, cold, done, hot, iron, rubber, sign, steel, white } from './siteParts.ts';

const violet=0xae73ff, shell=0x52577a, glass=0x1e3550;

function relay(number:string, color:number) {
  const m=new VoxelModel();
  m.fill(-14,0,-13,13,3,13,rubber).fill(-12,4,-11,11,11,10,shell).fill(-14,12,-12,13,14,13,white);
  m.fill(-13,15,-11,12,37,-3,steel).fill(-12,16,-2,11,35,0,black);
  m.fill(-8,15,4,7,16,11,rubber).fill(-5,17,6,4,17,9,white);
  for(const x of [-14,12]) m.fill(x,5,-9,x+1,38,3,iron);
  const panel=new VoxelModel().fill(-10,6,11,9,7,11,color,lit).fill(-12,37,-10,11,39,0,color,lit);
  sign(panel,number,0,19,1,color,3);
  // The number stays readable on the floor even while this ward is out.
  const scan=new VoxelModel().fill(-10,0,2,9,0,2,cold,lit);
  return done(m,40,{model:panel,animate(part,_t,_seed,dark){part.visible=!dark;}},
    {model:scan,animate(part,t,seed,dark){
      part.visible=!dark;
      part.position.y=unit*(26+9*Math.sin(t*2+seed));
    }});
}

function pod() {
  const m=new VoxelModel();
  m.fill(-13,0,-14,12,4,13,rubber).fill(-12,5,-13,11,14,12,shell).fill(-9,15,-12,8,15,10,black);
  m.fill(-6,16,-10,5,18,-5,white).fill(-7,16,-4,6,18,9,glass);
  for(const x of [-12,9]) m.fill(x,15,-13,x+2,20,12,steel);
  const lamp=new VoxelModel().fill(-9,12,13,8,13,13,acid,lit).fill(-10,18,-13,9,19,-12,violet,lit);
  const sheet=new VoxelModel().fill(-6,19,-3,5,20,7,white).fill(-6,21,-3,5,21,-1,shell);
  return done(m,24,{model:lamp,animate(part,_t,_seed,dark){part.visible=!dark;}},
    {model:sheet,animate(part,t,seed,dark){part.position.y=dark?0:unit*(1.1+Math.sin(1.8*t+seed));}});
}

function loopBed() {
  const m=new VoxelModel();
  m.fill(-31,0,-21,30,4,20,iron).fill(-28,5,-18,27,11,16,white).fill(-25,12,-16,24,13,14,black);
  m.fill(-21,14,-10,-10,17,8,white).fill(-9,14,-11,21,16,9,shell);
  m.fill(-25,6,-21,24,36,-16,steel).fill(-23,18,-15,22,34,-14,black);
  sign(m,'08',-12,21,-13,cold,2);
  for(const x of [-30,26]) {
    m.fill(x,6,-19,x+3,33,16,rubber).fill(x,32,-17,x+3,35,16,white);
    m.fill(x,15,17,x+3,26,18,hot,lit);
  }
  const trace=new VoxelModel().fill(-2,24,-13,6,25,-13,hot,lit).fill(6,24,-13,7,31,-13,hot,lit)
    .fill(8,20,-13,9,31,-13,hot,lit).fill(10,20,-13,11,25,-13,hot,lit).fill(12,24,-13,19,25,-13,hot,lit);
  const sealed=new VoxelModel().fill(-3,24,-13,19,25,-13,acid,lit).fill(-26,12,15,25,13,17,acid,lit);
  const scan=new VoxelModel().fill(-1,18,-12,1,18,13,hot,lit).fill(-1,14,13,1,17,13,hot,lit);
  return done(m,37,{model:trace,animate(p,_t,_seed,used){p.visible=!used;}},
    {model:scan,animate(p,t,_seed,used){p.visible=!used;p.position.x=unit*21*Math.sin(t*1.7);}},
    {model:sealed,animate(p,_t,_seed,used){p.visible=!!used;}});
}

function register() {
  const m=new VoxelModel().fill(-14,0,-6,13,3,6,rubber).fill(-10,4,-6,9,13,4,steel)
    .fill(-14,14,-7,13,16,6,white).fill(-12,17,-6,11,29,-2,black);
  sign(m,'C4',-6,21,-1,acid);
  for(let y=19;y<28;y+=2) m.fill(1,y,-1,9,y,-1,cold,lit);
  m.fill(3,17,0,8,17,7,white).fill(3,8,7,8,16,7,white);
  return done(m,30);
}

function lift() {
  const m=new VoxelModel().fill(-30,0,-13,29,29,11,rubber).fill(-26,1,-11,25,27,12,shell);
  m.fill(-2,1,13,1,28,13,black).fill(-26,29,-10,25,43,9,black);
  for(const x of [-28,24]) m.fill(x,2,13,x+3,26,13,acid,lit);
  sign(m,'EXIT',0,31,10,acid,2);
  return done(m,44);
}

function hatch() {
  const m=new VoxelModel().fill(-7,0,-7,7,4,7,black).fill(-6,5,-6,6,5,6,steel);
  for(let x=-6;x<7;x+=3) m.fill(x,6,-6,x+1,6,6,iron);
  m.fill(-7,6,-7,-6,15,7,rubber).fill(-7,16,-7,-6,16,7,amber,lit);
  m.fill(5,6,-7,6,15,7,rubber).fill(5,16,-7,6,16,7,amber,lit);
  return done(m,17);
}

export const CLINIC_BUILDERS = {
  pulseRelay:()=>relay('1',amber), voiceRelay:()=>relay('2',violet), sightRelay:()=>relay('3',acid),
  wardPod:pod, loopBed, wardRegister:register, clinicLift:lift, clinicHatch:hatch,
};
