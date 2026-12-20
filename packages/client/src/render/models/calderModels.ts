import { LOW_ROWS_BUILDERS } from './lowRowsModels.ts';
import { VOXEL_EMISSIVE as lit } from '../voxel/voxelKinds.ts';
import { VoxelModel } from '../voxel/voxelModel.ts';
import { black, rubber, iron, steel, white, crimson, red, hot, cyan, cold, acid, amber, done, sign, hazard } from './siteParts.ts';

type Style = 'arcade'|'stack'|'office'|'mill';

// Hollow shells keep even the tallest tower cheap to generate. These models
// use eight voxels per street tile, twice the scale of the kiosks below.
function tower(style:Style,seed:number) {
  const m=new VoxelModel();
  const flats=style==='stack', mill=style==='mill', corp=style==='office';
  const hue=flats?hot:mill?amber:corp?acid:cyan;
  const siding=flats?0x6b3847:mill?0x643727:corp?0x344552:0x373858;
  const floors=(corp?6:mill?2:flats?3:4)+(seed%2);
  const wide=corp?23:25, deep=20;
  const top=16+floors*11;
  const panel=(x:number,y:number,z:number)=> (x+y*2+z+seed)%7===0 ? 0x33404d:iron;
  m.fill(-27,0,-23,26,1,22,rubber).fill(-25,2,-21,24,14,-21,iron)
    .fill(-25,2,20,24,14,20,black).fill(-25,2,-20,-25,14,19,siding).fill(24,2,-20,24,14,19,siding);
  for (let x=-23;x<23;x+=8) {
    m.fill(x,3,21,x+5,12,21,corp?0x1f5d69:0x30354a);
    m.fill(x,11,22,x+4,11,22,hue,lit);
    if(mill || flats) for(let y=3;y<=11;y+=2) m.fill(x,y,22,x+5,y,22,steel);
  }
  for(let y=14;y<=16;y++) m.fill(-27,y,-22,26,y,22,y===15?hue:rubber,y===15?lit:undefined);
  for(let f=0;f<floors;f++) {
    const y=17+11*f;
    const w=wide-(corp && f>=4?4:0);
    m.fill(-w,y,-deep,w-1,y+10,-deep,siding).fill(-w,y,deep-1,w-1,y+10,deep-1,siding);
    m.fill(-w,y,-deep,-w,y+10,deep-1,siding).fill(w-1,y,-deep,w-1,y+10,deep-1,siding);
    for(const side of [-1,1]) {
      const z=side*deep-(side===1?0:1);
      const x=side*w-(side===1?0:1);
      m.fill(-w,y,z,w-1,y+1,z,black).fill(x,y,-deep,x,y+1,deep-1,black);
      for(let i=0;i<6;i++){
        const left=-w+2+i*7;
        const window=(seed+3*f+i*5+(side+1))%11;
        const colour=window<4?(window===0?cold:hue):corp?0x1e4962:0x1a263c;
        if(left+4<w) m.fill(left,y+3,z,left+4,y+(corp?9:7),z,colour,window<4?lit:undefined);
        m.fill(x,y+3,-18+6*i,x,y+7,-15+6*i,colour,window<4?lit:undefined);
      }
    }
    if(flats) {
      // Steel balconies with washing and condensers.
      m.fill(-26,y,20,25,y,23,steel).fill(-26,y+4,23,25,y+4,23,black);
      for(let x=-24;x<26;x+=5) m.fill(x,y,23,x,y+3,23,iron);
      const x=-20+((f*17+seed)%31);
      m.fill(x,y+1,22,x+6,y+5,23,0x78567f).fill(x+1,y+2,23,x+3,y+3,23,rubber);
    }
    if(corp) for(const x of [-w,w-1]) m.fill(x,y,20,x,y+10,20,hue,lit);
  }
  m.fill(-wide,top+1,-deep,wide-1,top+2,deep,iron);
  for(const x of [-16,6]) m.fill(x,top+3,-10,x+11,top+7,2,panel).fill(x+2,top+8,-8,x+9,top+8,0,black);
  if(mill) {
    for(const x of [-16,0,16]) {
      const h=top+(x===0?35:22);
      m.fill(x-4,top+3,-15,x+4,h,-7,0x57342e);
      for(let y=top+5;y<h;y+=8) m.fill(x-4,y,-15,x+4,y+1,-7,white);
      m.fill(x-5,h,-16,x+5,h+2,-6,iron).fill(x-3,h+3,-14,x+3,h+3,-8,amber,lit);
    }
    for(const x of [-22,17]) m.fill(x,3,22,x+3,top,23,0xbb6241);
  } else {
    m.fill(14,top+2,-4,15,top+15,-3,steel).fill(14,top+16,-4,15,top+17,-3,red,lit);
    if(corp) m.fill(-21,top+3,19,20,top+4,20,hue,lit);
  }
  const word=corp?'ESCROW':mill?'KILN':flats?(seed%2?'EEL':'ROOMS'):(seed%2?'ARCADE':'RADIO');
  m.fill(-16,17,21,15,25,22,rubber);
  sign(m,word,0,19,23,flats?amber:hue);
  if(!mill) {
    const banner=flats?'BAR':corp?'XVI':'MID';
    m.fill(-25,18,21,-18,44,22,corp?0x1c4861:crimson);
    [...banner].forEach((letter,i)=>sign(m,letter,-21,37-i*8,23,i%2===0?cold:amber));
  }
  return done(m,top+(mill?39:18));
}

function gate(site:string,colour:number) {
  const m=new VoxelModel();
  m.fill(-39,0,-23,38,3,22,black).fill(-37,4,-23,36,51,-18,iron)
    .fill(-36,4,-17,35,41,12,rubber).fill(-24,4,13,23,39,15,steel);
  for(const side of [-1,1]) {
    const x=side*30;
    m.fill(x-7,3,-22,x+7,48,19,iron).fill(x-5,6,20,x+5,44,20,white);
    m.fill(x-4,9,21,x+4,37,21,black).fill(x-2,11,22,x+2,35,22,colour,lit);
    for(let y=10;y<=30;y+=6) m.fill(x-3,y,22,x+3,y,22,iron);
    m.fill(x-7,3,20,x+7,6,22,hazard);
    m.fill(x-4,47,-12,x+4,53,-4,black).fill(x-3,54,-11,x+3,55,-5,red,lit);
    const u=side*11;
    m.fill(u-10,5,16,u+9,37,17,0x26324b).fill(u-7,12,18,u+6,31,18,iron);
    m.fill(u-1,9,19,u,29,19,colour,lit);
  }
  m.fill(-39,39,-20,38,49,22,black).fill(-37,50,-19,36,51,21,steel);
  m.fill(-26,34,20,25,36,22,colour,lit).fill(-22,4,18,21,4,22,hazard);
  m.fill(-32,39,22,31,52,22,rubber);
  sign(m,'SITE'+site,0,41,23,colour,2);
  return done(m,56);
}

function stop(word:string,colour:number) {
  const m=new VoxelModel();
  for(const x of [-19,19]) m.fill(x-1,0,-2,x+1,39,1,steel).fill(x,3,2,x,19,2,colour,lit);
  m.fill(-23,22,-4,22,43,3,iron).fill(-22,23,4,21,42,4,black);
  m.fill(-21,41,5,20,41,5,colour,lit);
  sign(m,'TRAM',0,34,5,cold);
  sign(m,word,0,25,5,colour);
  return done(m,44);
}

function bridgeSign(word: string, site: string, colour: number) {
  const m = new VoxelModel();
  m.fill(-5,0,-5,4,2,4,rubber).fill(-2,3,-2,1,24,1,steel);
  m.fill(-1,5,2,0,15,2,colour,lit);
  m.fill(-15,18,-3,14,36,3,iron).fill(-14,19,4,13,35,4,black);
  m.fill(-15,36,-3,14,36,4,colour,lit);
  sign(m,word,0,29,5,colour);
  sign(m,'SITE'+site,0,21,5,cold);
  return done(m,37);
}

function phone() {
  const m = new VoxelModel();
  m.fill(-14,0,-14,13,2,13,black).fill(-13,3,-13,12,4,12,hazard);
  // Open-fronted municipal booth with a recessed switchboard.
  m.fill(-12,5,-12,11,38,-8,crimson).fill(-10,7,-7,9,34,-6,iron);
  for (const x of [-12, 9]) {
    m.fill(x,5,-8,x+2,34,10,crimson).fill(x,8,11,x+2,27,11,white);
    m.fill(x+1,10,12,x+1,25,12,red,lit);
  }
  m.fill(-14,32,-14,13,41,13,crimson).fill(-13,33,14,12,40,14,black);
  sign(m,'SOS',0,35,15,cold);
  m.fill(-8,14,-5,7,29,-2,steel).fill(-7,15,-1,6,28,0,black);
  m.fill(-1,24,1,5,26,1,cyan,lit);
  for (const x of [0,2,4]) for (const y of [17,19,21]) m.set(x,y,1,white);
  m.fill(-6,18,1,-5,25,3,crimson);
  for (const y of [16,24]) m.fill(-7,y,2,-4,y+3,4,red);
  m.fill(-6,10,1,-6,15,1,rubber).fill(-6,10,1,2,10,1,rubber).fill(2,11,1,2,15,1,rubber);
  m.fill(-5,42,-5,4,43,4,steel).fill(-3,44,-3,2,48,2,crimson);
  const lamp = new VoxelModel().fill(-4,44,-4,3,48,3,red,lit).fill(-2,49,-2,1,49,1,white,lit);
  return done(m,50,{ model: lamp, animate(part,t,_seed,used) {
    const beat = t % 2;
    part.visible = !used && (beat < 0.22 || (beat > 0.36 && beat < 0.58));
  }});
}

export const CALDER_BUILDERS = {
  ...LOW_ROWS_BUILDERS,
  calderPhone:phone,
  calderWay09:()=>bridgeSign('CENTRAL','09',cyan),
  calderWay16:()=>bridgeSign('GLASS','16',acid),
  calderWay42:()=>bridgeSign('KILN','42',amber),
  calderWay07:()=>bridgeSign('ROWS','07',hot),
  calderArcade:(seed:number)=>tower('arcade',seed),
  calderStack:(seed:number)=>tower('stack',seed),
  calderOffice:(seed:number)=>tower('office',seed),
  calderMill:(seed:number)=>tower('mill',seed),
  calderGate09:()=>gate('09',cyan), calderGate07:()=>gate('07',hot),
  calderGate16:()=>gate('16',acid), calderGate42:()=>gate('42',amber),
  calderStop09:()=>stop('CENTRAL',cyan), calderStop07:()=>stop('LOWROWS',hot),
  calderStop16:()=>stop('GLASS',acid), calderStop42:()=>stop('KILN',amber),
};
