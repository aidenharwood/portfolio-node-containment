import { WARDS, BELOW_START, CALDER_STOPS, returnPoint, SIZE, floorNames, type Ward } from '../../packages/shared/src/content/span/calder.ts';
import { MAP_LEGEND } from '../../packages/shared/src/world/tiles.ts';
import type { TileRect, Facing } from '../../packages/shared/src/world/geometry.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';

const terminal = (south: boolean) => ({x:31, y:south ? 65 : 6, width:18, height:9});

function blueprint(id:string, width:number, height:number) {
  const steps:DistrictLayout['steps']=[{kind:'patch',rect:{x:0,y:0,width,height},tile:'water'}];
  const objects:DistrictLayout['objects']=[], creatures:DistrictLayout['creatures']=[], npcs:DistrictLayout['npcs']=[];
  function paint(x:number,y:number,width:number,height:number,symbol:string) {
    steps.push({kind:'patch',rect:{x,y,width,height},tile:MAP_LEGEND[symbol]!});
  }
  function put(object:string,x:number,y:number,facing:Facing='south') {
    if(object==='street-lamp') paint(x,y,1,1,';');
    objects.push({id:id+'-'+object+'-'+x+'-'+y,object,at:{x,y},...(facing==='south'?{}:{facing})});
  }
  function person(npc:string,x:number,y:number) {
    npcs.push({id:npc,npc,at:{x,y}});
  }
  function enemy(creature:string,x:number,y:number) {
    creatures.push({id:id+'-'+creature+'-'+x+'-'+y,creature,at:{x,y}});
  }
  function layout(rooms:Record<string,TileRect>) {
    return {size:{width,height},steps:[...Object.entries(rooms).map(([id,rect])=>({
      kind:'room' as const,id,rect,floor:'paving' as const,shape:'rect' as const,
    })),...steps],objects,creatures,npcs,lights:[],tiles:[],decals:[],setPieces:[],furnish:{},
      dressing:Object.fromEntries(Object.keys(rooms).map(key=>[key,
        id==='ward-07' && key==='vault' ? {theme:'ward' as const,also:['street' as const],people:0}
        : key==='bent-eel' || key==='lantern-steps' ? {theme:'canteen' as const,also:['street' as const],people:0}
        : {theme:'street' as const,people:0}]))};
  }
  return {paint,put,person,enemy,steps,layout};
}

function surface(w:Ward): DistrictLayout {
  const {id,site} = w;
  const b = blueprint(id,SIZE,SIZE);
  const {paint,put,person,enemy} = b;
  const south = w.y === 1, east = w.x === 1;
  const rooms: Record<string,TileRect> = {
    streets:{x:0,y:0,width:SIZE,height:SIZE}, 'tram-terminal':terminal(south),
  };
  const areas = [
    {id:'streets',name:w.name,rect:rooms.streets!,safe:true},
    {id:'tram-terminal',name:w.name+' Station',rect:rooms['tram-terminal']!,safe:true},
  ];
  function area(key:string,name:string,rect:TileRect,safe:boolean) {
    rooms[key]=rect;
    areas.push({id:key,name,rect,safe});
  }
  // Through boulevards, quieter canal crossings and promenades. The rails
  // close around the outside of the city, leaving pedestrians inside the loop.
  paint(east?2:6,south?2:9,72,69,'P');
  for(const a of [21,40,60]) {
    paint(a-2,south?2:9,5,69,'^');
    paint(east?2:6,a-2,72,5,'^');
  }
  for(const a of [21,40,60]) {
    const sideX = east?'west':'east', sideY = south?'north':'south';
    paint(east?0:77,a-4,3,9,'=');
    paint(a-4,south?0:77,9,3,'=');
    for(const side of [sideX,sideY] as const) b.steps.push({
      kind:'exit',id:side+a,room:'streets',side,width:9,offset:a-4,gate:false,floor:'grate',
    });
  }
  // At each crossing the sign takes the colour of the opposite bank.
  const across = WARDS.find(other => other.y === w.y && other.x !== w.x)!;
  const along = WARDS.find(other => other.x === w.x && other.y !== w.y)!;
  for (const a of [21,40,60]) {
    put('calder-toward-' + across.site, east ? 3 : 75, a - 4);
    put('calder-toward-' + along.site, a - 4, south ? 3 : 75);
  }
  const [phoneX, phoneY] = { '09':[73,54], '16':[24,74], '42':[4,24], '07':[56,6] }[site] as [number, number];
  paint(phoneX-1, phoneY-1, 4, 4, '.');
  put('calder-sos-' + site, phoneX, phoneY);
  const trackY=south?71:7;
  paint(east?74:4,south?0:7,2,73,'T');
  paint(east?0:4,trackY,76,2,'T');
  const room=terminal(south);
  paint(30,room.y-1,20,11,'C');
  paint(31,room.y,18,9,'.');
  paint(31,south?73:6,18,1,'C');
  paint(30,trackY,20,2,'T');
  paint(39,south?64:15,3,1,'D');
  for(const x of [30,49]) paint(x,south?67:11,1,2,'D');
  for(const x of [33,46]) put('street-lamp',x,south?66:13);
  put('calder-stop-'+site,34,south?63:16);
  put('calder-stop-'+site,44,south?63:16);
  const {x:ex,y:ey}=w.entrance;
  paint(ex-1,ey-1,7,6,'.');
  paint(ex,ey+3,5,1,'!');
  put('calder-gate-'+site,ex,ey);
  put('s09-pylon',ex-1,ey+2);
  put('s09-pylon',ex+5,ey+2);

  // Two-sided lots around the avenues. Each building has an actual solid
  // footprint. Leave back alleys to get around a block from either street.
  function block(x:number,y:number,kind:string) {
    put('calder-'+kind,x,y);
    paint(x,y,7,6,kind==='mill'?'%':kind==='stack'?'-':';');
  }
  for(const x of [17,25,36,44,56,64]) for(const y of [17,36,44,56,64]) {
    if ((y===17 || y===64) && (x===36 || x===44 || x===64)) continue;
    if (site==='42' && (y===64 || (x===25 && y===17))) continue;
    if (site==='07') continue;
    put((x+y)%3===0?'steam-vent':'street-lamp',x,y);
  }
  if(site==='09') {
    // Central concourse and the covered night market.
    for(const [x,y] of [[10,12],[10,27],[23,11],[52,11],[63,14],[47,26],[64,29],[9,48],[28,46],[64,48]] as const) block(x,y,'arcade');
    for(const x of [10,26,47]) block(x, x<40?67:48,'office');
    paint(33,30,14,5,';');
    put('calder-clock',38,30);
    put('s09-pickup',29,29);
    put('s09-locker',31,29);
    put('s09-orders',33,29);
    person('calder-rae',37,22);
    person('calder-min',54,31);
    person('calder-lin',37,19);
    person('calder-illo',50,68);
    person('calder-kit',23,39);
    put('calder-harbour',9,21);
    put('parked-bike',26,31);
    put('holo-billboard',50,21);
    for(const x of [47,52,64,69]) {
      put('market-stall',x,66);
      put('food-stall',x,71);
      put('street-tree',x+2,69);
    }
    put('s09-oven',55,70);
    put('s09-market',51,32);
    put('calder-cache',14,63);
    put('calder-kiosk',29,17);
  } else if(site==='16') {
    // A reflecting pool bisects the company gardens. Only the courier
    // quarantine west of it is dangerous.
    for(const [x,y] of [[9,12],[9,28],[25,27],[51,11],[63,13],[63,25],[46,30],[63,47],[27,46],[47,67],[66,66]] as const) block(x,y,'office');
    for(const x of [29,50,66]) {
      paint(x-2,55,7,3,'w');
      put('street-tree',x-2,53);
      put('street-tree',x+4,53);
    }
    paint(45,45,11,11,'+');
    put('s09-tree',48,47);
    put('s09-culture',49,53);
    put('s09-culture',52,53);
    person('calder-jun',49,22);
    person('calder-rin',45,19);
    person('calder-joss',55,46);
    person('calder-edy',23,22);
    put('s09-pickup',51,22);
    put('s09-synth',50,26);
    put('calder-kiosk',56,28);
    put('calder-cache',69,61);
    area('couriers','Courier quarantine',{x:7,y:45,width:12,height:30},false);
    for(const y of [49,57,69]) enemy('s09-monitor',12,y);
    for(const y of [45,52,65]) put('s09-rack',9,y);
    put('s09-leak',15,66);
    put('s09-leak',15,70);
  } else if(site==='07') {
    area('rag-market','Rag Market',{ x:7,y:12,width:42,height:16 },true);
    area('lantern-steps','Lantern Steps',{ x:23,y:33,width:19,height:10 },true);
    area('bent-eel','The Bent Eel',{ x:31,y:43,width:14,height:14 },true);
    // Three old locks cut through the street grid. Keep all twelve external
    // bridge approaches in place so the rest of the city is still walkable.
    paint(6,24,51,24,';');
    paint(31,46,25,12,';');
    paint(25,28,22,17,'-');
    paint(32,47,17,10,'-');
    paint(6,34,17,5,'w');
    paint(19,30,8,7,'w');
    paint(24,26,22,7,'w');
    paint(42,28,5,21,'w');
    paint(42,47,10,10,'w');
    paint(48,53,4,12,'w');
    paint(12,33,3,7,'-');
    paint(31,25,3,9,'-');
    paint(41,40,7,3,'=');
    paint(47,59,6,2,'-');
    paint(31,34,3,11,';');
    paint(19,40,14,3,';');
    paint(19,42,5,6,';');
    paint(50,8,5,26,'w');
    for(const y of [14,20,29]) paint(50,y,5,2,'-');
    put('calder-cache',54,29);

    for(const [x,y] of [[9,6],[26,7],[39,5],[66,6],[10,25],[47,23],[66,29],
      [8,46],[15,50],[54,45],[66,49],[11,63],[23,63],[60,63]] as const) block(x,y,'stack');
    for (const [x,y] of [[17,17],[37,17],[56,17],[64,17],[56,36],
      [48,40],[17,57],[44,58],[57,55],[64,44],[53,64]] as const) put('street-lamp',x,y);
    for (const [x,y] of [[8,32],[25,34],[54,51],[37,11],[68,63]] as const) put('rows-laundry',x,y);
    for (const [x,y] of [[10,16],[24,16],[31,16],[46,17],[66,16]] as const) {
      put('street-stall',x,y);
      put('s09-fibre',x+1,y-3);
    }
    put('calder-kiosk',23,55);
    person('calder-nell',34,52);
    person('calder-mei',35,60);
    person('calder-os',28,18);
    person('calder-bea',61,43);
    put('parked-bike',31,53);
    put('s09-press',13,55);
    put('s09-strip',29,35);
    put('s09-strip',39,34);
    put('s09-strip',39,46);
    put('rows-eel',32,47);
    put('rows-meter',38,49);
    put('rows-line',25,37);
    put('rows-steps',31,37);
    put('rows-quay',37,37);
    put('s09-culture',28,44);
    put('s09-culture',30,44);
    for (const y of [44,47,50]) put('eel-trap',41,y);
    paint(35,26,4,2,'-');
    paint(42,53,4,2,'-');
    put('rows-punt-north',35,26);
    put('rows-punt-south',42,53);
    area('drain','The spillway',{x:45,y:23,width:26,height:14},false);
    for(const x of [48,58,65]) enemy('s09-strainer',x,33);
    for(const x of [56,59,64]) put('s09-drone',x,26);
  } else {
    for(const [x,y] of [[7,6],[25,5],[46,6],[65,5],[10,26],[27,28],[65,26],[8,49],[26,46],[64,46],[12,62],[51,62],[64,61]] as const) block(x,y,'mill');
    paint(44,24,14,13,'%');
    paint(46,26,10,9,'!');
    put('s09-core',48,28);
    for(const x of [45,55]) {
      put('s09-fan',x,24);
      put('s09-fan',x,34);
    }
    area('slag','Slag pits',{x:43,y:23,width:16,height:15},false);
    enemy('s09-cinder',46,30);
    enemy('s09-cinder',54,27);
    enemy('s09-cinder',50,35);
    for(const x of [9,24,30,47,64]) {
      put('cargo-container',x,16);
      put('s09-spool',x+1,14);
      put('s09-shaft',x+2,12);
    }
    person('calder-tor',48,54);
    person('calder-raj',45,60);
    person('calder-nellis',24,19);
    person('calder-beauden',40,44);
    put('s09-furnace',47,50);
    put('s09-press',49,50);
    put('calder-kiosk',60,51);
    put('calder-cache',11,35);
  }
  return {
    id,name:w.name,subtitle:w.description,tier:site==='09'?1:site==='07'?3:5,region:'kestrel-reach',
    ambience:{ darkness:0.77,tint:w.colour,fog:site==='42'?'#341825':'#161935',sky:'#070d23',weather:site==='42'?['embers','ash']:['rain','mist'],haze:1.1 },
    ...b.layout(rooms),
    areas: areas.map(a=>({room:a.id,name:a.name,safe:a.safe})),
    anchors:{arrival:returnPoint(w),tramPlatform:CALDER_STOPS.find(s=>s.districtId===id)!.platform},
    recovery:{districtId:'calder-central',anchor:'arrival'},
    assemblies:[{id:id+'-car',assembly:'tram-car',at:{x:37,y:trackY}}],
  };
}

function basement(w:Ward): DistrictLayout {
  const id=w.floor;
  const b=blueprint(id,44,34);
  const {paint,put,enemy}=b;
  const rooms={
    threshold:{x:15,y:22,width:14,height:10}, vault:{x:1,y:1,width:42,height:21},
  };
  const surface=w.site==='07'?'+':w.site==='16'?';':'%';
  paint(14,21,16,12,'#');
  paint(15,22,14,10,'.');
  paint(1,1,42,21,'#');
  paint(2,2,40,19,surface);
  paint(20,21,4,1,'D');
  put('calder-up-'+w.site,19,28);
  put('s09-locker',16,25);
  put('s09-pylon',26,25);
  for (const x of [18,25]) put('s09-strip',x,23);
  put('calder-read-'+w.site,20,4);
  for(const x of [14,28]) {
    paint(x,5,2,13,'w');
    paint(x,11,2,3,'=');
    put('s09-strip',x,4);
    put('s09-strip',x,18);
  }
  if(w.site==='07') {
    for(const x of [4,9,31,37]) for(const y of [5,10,16]) put('s09-pod',x,y);
    put('s09-cradle',20,14);
    put('s09-synth',35,8);
    enemy('s09-strainer',9,13);
    enemy('s09-strainer',31,13);
    enemy('s09-strainer',22,10);
  } else if(w.site==='16') {
    for (const x of [5,11,31,38]) for (const y of [5,9,13,17]) put('s09-rack',x,y);
    put('s09-clock',19,14);
    put('s09-film',32,5);
    for (const x of [7,18,26,35]) enemy('s09-monitor',x,11);
  } else {
    for (const x of [4,10,31,38]) for (const y of [4,15]) put('s09-fan',x,y);
    paint(17,9,10,10,'!');
    put('s09-core',19,12);
    put('s09-furnace',32,11);
    for(const x of [5,12,17,26,38]) enemy('s09-cinder',x,8);
  }
  put('calder-cache',39,19);
  return {
    id,name:floorNames[w.site]!,subtitle:'Calder Containment Authority',tier:5,region:'kestrel-reach',
    ambience:{darkness:0.74,tint:w.colour,fog:'#100f29',weather:w.site==='42'?['sparks']:[],haze:0.9},
    ...b.layout(rooms), areas:[{room:'threshold',name:'Decontamination',safe:true},
      {room:'vault',name:floorNames[w.site]!,safe:false}],
    anchors:{arrival:BELOW_START},recovery:{districtId:w.id,anchor:'arrival'},assemblies:[],
  };
}

export const CALDER_LAYOUTS = [...WARDS.map(surface), ...WARDS.slice(1).map(basement)];
