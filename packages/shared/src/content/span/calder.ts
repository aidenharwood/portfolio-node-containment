import type { DistrictDefinition, NpcPlacement, ObjectPlacement, CreaturePlacement } from '../../world/district.ts';
import type { TilePoint, TileRect, Facing } from '../../world/geometry.ts';
import type { LevelRecipe } from '../../world/level.ts';
import type { TramLineDefinition, TramStationDefinition } from '../../world/tram.ts';
import type { DistrictExit } from '../../world/blueprint.ts';

// The central canal and its two branches are district boundaries. Coordinates
// here are local to a ward. All four are streamed on the same surface.
const SIZE = 80;
export const CITY_ID = 'calder';
export const WARDS = [
  { id:'calder-central', name:'Central', description:'Civic district', x:0, y:0, site:'09', floor:'site-09', colour:'#4fd8ff', entrance:{x:29,y:20} },
  { id:'glass-mile', name:'Glass Mile', description:'Corporate district', x:1, y:0, site:'16', floor:'vault-16', colour:'#50ffd0', entrance:{x:54,y:20} },
  { id:'kiln-belt', name:'Kiln Belt', description:'Industrial district', x:1, y:1, site:'42', floor:'kiln-42', colour:'#ff8834', entrance:{x:52,y:49} },
  { id:'low-rows', name:'Low Rows', description:'Canalside slums', x:0, y:1, site:'07', floor:'ward-07', colour:'#ff579b', entrance:{x:25,y:50} },
] as const;

type Ward = typeof WARDS[number];
export const CITY_START = { x:31, y:25 };
export const BELOW_START = { x:21, y:26 };
export const returnPoint = (ward: Ward): TilePoint => ({x:ward.entrance.x+2, y:ward.entrance.y+5});
const terminal = (south: boolean) => ({x:31, y:south ? 65 : 6, width:18, height:9});
export const CALDER_STOPS: TramStationDefinition[] = WARDS.map(w => ({
  id:w.id+'-station', name:w.name, districtId:w.id, areaId:'tram-terminal',
  platform:{x:40, y:w.y ? 69 : 10}, alwaysKnown:true,
}));
export const CALDER_LINES: TramLineDefinition[] = [
  { id:'calder-orbital', name:'Calder Orbital', color:'#45f5eb', stations:CALDER_STOPS.map(s=>s.id) },
  { id:'canal-local', name:'Canal Local', color:'#ff579b', stations:['low-rows-station','calder-central-station'] },
  { id:'quay-express', name:'Harbour Express', color:'#ffbc55', stations:['calder-central-station','kestrel-commons-station'] },
];

export const CITY_LEVEL: LevelRecipe = () => ({
  id:CITY_ID, name:'Calder City', kind:'floor', depth:0, capacity:240,
  spawn:{ districtId:'calder-central', position:CITY_START },
  districts:WARDS.map(w=>({districtId:w.id,origin:{x:w.x*SIZE,y:w.y*SIZE}})), connectors:[],
});

const floorNames: Record<string,string> = {
  '16':'Site 16 · Escrow Vault', '42':'Site 42 · The Furnace', '07':'Site 07 · Mercy Ward',
};
export const CITY_BASEMENTS: LevelRecipe[] = WARDS.slice(1).map(w => () => ({
  id:w.floor, name:floorNames[w.site]!, kind:'floor', depth:-1, capacity:100,
  spawn:{districtId:w.floor,position:BELOW_START}, districts:[{districtId:w.floor,origin:{x:0,y:0}}], connectors:[],
}));

function blueprint(id:string, width:number, height:number) {
  const map = Array.from({length:height},()=>Array<string>(width).fill('w'));
  const objects:ObjectPlacement[] = [], creatures:CreaturePlacement[] = [], npcs:NpcPlacement[] = [];
  function paint(x:number,y:number,w:number,h:number,tile:string) {
    for(let row=y;row<y+h;row++) map[row]!.fill(tile,x,x+w);
  }
  function put(objectId:string,x:number,y:number,facing:Facing='south') {
    if(objectId==='street-lamp') paint(x,y,1,1,';');
    objects.push({instanceId:id+'-'+objectId+'-'+x+'-'+y,objectId,position:{x,y},facing});
  }
  function person(npcId:string,x:number,y:number) {
    npcs.push({instanceId:npcId,npcId,position:{x,y}});
  }
  function enemy(creatureId:string,x:number,y:number) {
    creatures.push({instanceId:id+'-'+creatureId+'-'+x+'-'+y,creatureId,position:{x,y}});
  }
  return {paint,put,person,enemy,objects,creatures,npcs,rows:()=>map.map(row=>row.join(''))};
}

function surface(w:Ward): DistrictDefinition {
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
  function risk(key:string,name:string,rect:TileRect) {
    rooms[key]=rect;
    areas.push({id:key,name,rect,safe:false});
  }
  const exits:Record<string,DistrictExit> = {};
  // Through boulevards, quieter canal crossings and promenades. The rails
  // close around the outside of the city, leaving pedestrians inside the loop.
  paint(east?2:6,south?2:9,72,69,'P');
  for(const a of [21,40,60]) {
    paint(a-2,south?2:9,5,69,'^');
    paint(east?2:6,a-2,72,5,'^');
  }
  for(const a of [21,40,60]) {
    const sideX = east?'west':'east', sideY = south?'north':'south';
    const tiles=(horizontal:boolean)=>Array.from({length:9},(_,i)=>horizontal?
      {x:a-4+i,y:south?0:79}:{x:east?0:79,y:a-4+i});
    paint(east?0:77,a-4,3,9,'=');
    paint(a-4,south?0:77,9,3,'=');
    exits[sideX+a]={side:sideX,tiles:tiles(false),gate:false};
    exits[sideY+a]={side:sideY,tiles:tiles(true),gate:false};
  }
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
    if (site==='07' && y===64 && x<30) continue;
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
    put('s09-pickup',51,22);
    put('s09-synth',50,26);
    put('calder-kiosk',56,28);
    put('calder-cache',69,61);
    risk('couriers','Courier quarantine',{x:7,y:45,width:12,height:30});
    for(const y of [49,57,69]) enemy('s09-monitor',12,y);
    for(const y of [45,52,65]) put('s09-rack',9,y);
    put('s09-leak',15,66);
    put('s09-leak',15,70);
  } else if(site==='07') {
    // Tenement rows around an open drain with narrow plank crossings.
    for(const [x,y] of [[9,6],[26,7],[47,6],[66,6],[10,26],[26,27],[47,25],[66,29],[10,48],[46,46],[64,49],[11,63],[23,63],[60,63]] as const) block(x,y,'stack');
    paint(51,8,4,26,'w');
    for(const y of [14,20,29]) paint(51,y,4,2,'-');
    put('calder-cache',54,29);
    for(const x of [12,24,31,47,64]) {
      put('street-stall',x,16);
      put('s09-fibre',x+1,13);
    }
    put('calder-kiosk',33,50);
    person('calder-nell',34,54);
    put('s09-oven',29,47);
    put('parked-bike',31,53);
    put('s09-press',13,55);
    risk('drain','The spillway',{x:45,y:23,width:26,height:14});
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
    risk('slag','Slag pits',{x:43,y:23,width:16,height:15});
    enemy('s09-cinder',46,30);
    enemy('s09-cinder',54,27);
    enemy('s09-cinder',50,35);
    for(const x of [9,24,30,47,64]) {
      put('cargo-container',x,16);
      put('s09-spool',x+1,14);
      put('s09-shaft',x+2,12);
    }
    person('calder-tor',48,54);
    put('s09-furnace',47,50);
    put('s09-press',49,50);
    put('calder-kiosk',60,51);
    put('calder-cache',11,35);
  }
  return {
    id,name:w.name,subtitle:w.description,tier:site==='09'?1:site==='07'?3:5,region:'kestrel-reach',
    ambience:{ darkness:0.77,tint:w.colour,fog:site==='42'?'#341825':'#161935',sky:'#070d23',weather:site==='42'?['embers','ash']:['rain','mist'],haze:1.1 },
    map:b.rows(), rooms,areas,exits,anchors:{arrival:returnPoint(w),tramPlatform:CALDER_STOPS.find(s=>s.districtId===id)!.platform},
    recovery:{districtId:'calder-central',position:CITY_START},
    npcs:b.npcs,objects:b.objects,creatures:b.creatures,lights:[],
    assemblies:[{instanceId:id+'-car',assemblyId:'tram-car',position:{x:37,y:trackY}}],
  };
}

function basement(w:Ward): DistrictDefinition {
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
    rooms,map:b.rows(),areas:[{id:'threshold',name:'Decontamination',rect:rooms.threshold,safe:true},
      {id:'vault',name:floorNames[w.site]!,rect:rooms.vault,safe:false}],
    anchors:{arrival:BELOW_START},recovery:{districtId:w.id,position:returnPoint(w)},
    npcs:[],objects:b.objects,creatures:b.creatures,lights:[],
  };
}

export const CALDER_DISTRICTS = [...WARDS.map(surface), ...WARDS.slice(1).map(basement)];
