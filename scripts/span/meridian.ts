import { CLINIC, ADMISSIONS, SPILL, SPILL_WIDTH, CLINIC_DOOR, FLOODLINE_ROUTES, FLOODLINE, WORKS, ARRIVAL, HEADHOUSE, INTAKE } from '../../packages/shared/src/content/span/meridian.ts';
import { MAP_LEGEND } from '../../packages/shared/src/world/tiles.ts';
import type { TileRect } from '../../packages/shared/src/world/geometry.ts';
import type { DistrictLayout } from '../../packages/shared/src/world/layoutSchema.ts';

// Draw the landscape first and bake horizontal runs. This keeps the same
// geography for collision, minimap, click routing and the chunk worker.
function blueprint(id: string, width: number, height: number) {
  const ground = Array.from({length: height}, () => Array<string>(width).fill('w'));
  const objects: DistrictLayout['objects'] = [], creatures: DistrictLayout['creatures'] = [], npcs: DistrictLayout['npcs'] = [];
  function paint(x: number, y: number, w: number, h: number, tile: string) {
    for (let row=y; row<y+h; row++) ground[row]!.fill(tile,x,x+w);
  }
  function put(object: string, x: number, y: number) {
    objects.push({id:id+'-'+object+'-'+x+'-'+y,object,at:{x,y}});
  }
  function person(npc: string, x: number, y: number) {
    npcs.push({id:npc,npc,at:{x,y}});
  }
  function enemy(creature: string, x: number, y: number) {
    creatures.push({id:id+'-'+creature+'-'+x+'-'+y,creature,at:{x,y}});
  }
  const steps: DistrictLayout['steps'] = [], areas: DistrictLayout['areas'] = [];
  function area(room: string, name: string, rect: TileRect, safe=true) {
    steps.push({kind:'room',id:room,rect,floor:'paving',shape:'rect'});
    areas.push({room,name,safe});
  }
  function bake() {
    if (id === FLOODLINE || id === SPILL) {
      for (const offset of [21,43]) steps.push({kind:'exit', id:'footbridge-'+offset,
        room:id === SPILL ? 'spill' : 'district', side:id === SPILL ? 'east' : 'west',
        floor:'grate',width:3,offset,gate:true});
    }
    for (const [y,row] of ground.entries()) {
      for (let x=0; x<width;) {
        let end=x+1;
        while (end<width && row[end]===row[x]) end++;
        steps.push({kind:'patch',rect:{x,y,width:end-x,height:1},tile:MAP_LEGEND[row[x]!]!});
        x=end;
      }
    }
    return {id, size:{width,height},steps,objects,creatures,npcs,areas,lights:[],tiles:[],decals:[],setPieces:[],furnish:{},
      dressing:Object.fromEntries(areas.map(a=>[a.room, {theme:'street' as const,people:0}])),
      recovery:{districtId:FLOODLINE,anchor:'start'},assemblies:[]};
  }
  return {objects,paint,ground,put,person,enemy,area,bake};
}

function floodline(): DistrictLayout {
  const b = blueprint(FLOODLINE,96,80);
  const {paint,put,person,enemy,area} = b;
  // Two reclaimed blocks. Leave the canal open behind the bridges so
  // both crossings are legible on foot and on the transit map.
  paint(3,9,43,57,'P');
  paint(9,66,29,5,',');
  paint(21,64,10,12,'=');
  paint(54,6,39,55,',');
  paint(58,61,29,7,'=');
  paint(5,21,40,3,'^');
  paint(23,16,5,49,'^');
  paint(9,21,4,39,'^');
  paint(10,56,35,4,'^');
  paint(4,43,41,3,'^');
  paint(37,21,7,23,'%');
  paint(54,20,37,4,'^');
  paint(58,22,4,39,'^');
  paint(69,22,5,24,'^');
  paint(54,43,37,4,'^');
  paint(85,23,4,22,'^');
  paint(65,48,21,12,'%');
  for (const y of [20,43]) {
    paint(43,y,14,4,'=');
    for(const x of [44,49,55]) for(const row of [y,y+3]) put('fl-guide',x,row);
    for(const x of [42,57]) put('waypost',x,y+3);
  }
  for(const y of [21,43]) {
    paint(0,y,6,3,'=');
    for(const row of [y,y+2]) put('sp-marker',2,row);
    put('sp-routes',3,y-1);
  }
  paint(0,7,3,2,'T');
  // North terminus. The rails face the open water, behind the turnstiles.
  paint(3,7,43,2,'T');
  paint(15,5,20,11,'C');
  paint(16,6,18,9,'.');
  paint(16,6,18,1,'C');
  paint(15,7,20,2,'T');
  paint(24,15,3,1,'D');
  for(const x of [15,34]) paint(x,11,1,2,'D');
  put('w1-strip',18,13);
  put('fl-guide',29,13);
  put('waypost',23,16);
  person('line-rae',28,16);
  // Apartments and corporate spires flank the public concourse.
  for(const [x,y] of [[5,10],[36,10],[5,25],[15,25],[21,31],[4,49],[14,60],[31,60],
    [55,7],[84,8],[75,26],[63,32],[81,35],[55,48]] as const) put('fl-stack',x,y);
  for(const [x,y] of [[4,33],[14,33],[30,24],[39,47],[14,49],[55,30],[78,7],[77,62]] as const) put('fl-spire',x,y);
  put('fl-clinic',16,16);
  put('fl-clinic',62,25);
  put('fl-clinic',37,52);
  // Block 12. Give the eye its own warning apron and a clear approach.
  paint(21,37,9,6,'.');
  paint(24,41,5,1,'!');
  paint(31,34,6,6,'=');
  put('ration-terminal',25,39);
  put('service-line',28,40);
  person('dr-nia',23,42);
  put('rig-shop',31,34);
  person('tech-bo',31,41);
  for(const [i,key] of ['furnace','press','synth'].entries()) put('w1-'+key,31+i*2,39);
  put('waypost',28,45);
  put('fl-gate',32,49);
  put('fl-vend',35,49);
  for(const x of [28,31,34]) {
    paint(x,30,2,3,'.');
    put('w1-culture',x,30);
    put('w1-culture',x,32);
  }
  for(const [x,y] of [[39,35],[42,32],[40,31],[76,54],[81,57]] as const) put('w1-drone',x,y);
  for(const [x,y] of [[39,40],[41,42],[38,28],[61,29],[67,51]] as const) put('w1-residue',x,y);
  for(const [x,y] of [[38,36],[41,33],[42,30],[42,37],[40,43],[37,38],[67,55],[79,52],[71,57]] as const) put('scrap-mound',x,y);
  // Food on the tram approaches, buyback at the salvage yard and west alley.
  for (const [x,y] of [[17,45],[64,61]] as const) put('fl-eel',x,y);
  for (const [x,y] of [[13,19],[75,39]] as const) put('fl-cup',x,y);
  for (const [x,y] of [[5,40],[37,17]] as const) put('fl-bolt',x,y);
  person('logistics-uma',19,48);
  put('w1-oven',16,48);
  put('w1-locker',21,46);
  put('w1-orders',23,46);
  for(const [x,y] of [[15,42],[29,46],[31,51],[34,51],[20,39],[32,19],[7,56],[64,22],[80,42],[32,56],[56,59],[6,20]] as const) put('fl-bike',x,y);
  for(const [x,y] of [[14,39],[21,41],[30,37],[37,41],[21,48],[29,50],[15,55],[23,62],[30,60],[8,45],[5,17],[19,31],[22,19],[37,24],[45,28],[45,37],[55,27],[55,40],[63,40],[75,38],[83,21],[90,31],[89,48],[85,58],[63,55],[62,65],[75,52]] as const) put('fl-guide',x,y);
  for(const [x,y] of [[18,40],[4,47],[38,16],[29,59],[54,36],[80,36],[16,24],[13,52],[77,60]] as const) put('fl-vend',x,y);
  put('dead-phone',11,38);
  person('courier-max',13,41);
  // Rinse Row occupies the old outfall deck west of the riverbus.
  // A lane between the pods and WASH loops back via the pier walk.
  paint(2,60,11,12,',');
  paint(2,72,16,3,'=');
  paint(3,75,4,2,'=');
  paint(11,66,10,6,'P');
  paint(18,68,5,3,'=');
  paint(4,58,6,5,'.');
  paint(10,60,3,7,'=');
  paint(13,66,4,2,'.');
  put('fl-wash',5,59);
  put('fl-patch',13,66);
  put('fl-rack',3,66);
  put('fl-rack',10,71);
  put('fl-lint',4,75);
  put('fl-horn',28,70);
  put('fl-guide',3,62);
  put('fl-guide',7,70);
  put('fl-guide',18,69);
  put('w1-strip',5,74);
  person('washer-mina',7,62);
  person('deckhand-dew',27,71);
  for (const [id, stops] of Object.entries(FLOODLINE_ROUTES)) {
    const first = stops[0]!;
    person(id, first.x, first.y);
  }
  put('ferry',24,72);
  put('waypost',23,65);
  for(const x of [21,30]) for(const y of [68,72,75]) put('w1-strip',x,y);
  // Corporate side. A narrow vehicle checkpoint and twin isolation towers.
  paint(63,9,17,11,'.');
  paint(67,18,9,2,'!');
  paint(69,20,5,2,'=');
  put('w1-airlock',68,14);
  put('return-line',66,20);
  for(const x of [64,78]) for(const y of [13,20]) put('w1-pylon',x,y);
  for(const x of [63,66,74,77]) put('fl-gate',x,19);
  for(const x of [65,73]) put('fl-filter',x,8);
  person('watch-jin',76,21);
  put('waypost',78,48);
  put('scald-sample',83,48);
  for(const [x,y] of [[82,47],[80,48],[79,49],[86,49],[67,56],[68,56],[74,50],[41,28],[38,33],[43,40],[55,24],[63,11],[81,18],[57,56],[68,61],[14,30],[4,58],[38,61]] as const) put('fl-waste',x,y);
  enemy('wire-crawler',39,27);
  enemy('wire-crawler',41,34);
  enemy('patch-jay',41,18);
  enemy('drill-sentry',72,52);
  enemy('drill-sentry',79,51);
  area('district','Floodline',{x:0,y:0,width:96,height:80});
  area('plaza','Block 12',{x:8,y:33,width:29,height:22});
  area('stacks','Scrap Row',{x:37,y:16,width:9,height:27},false);
  area('boundary','Stillwater Works',{x:62,y:7,width:19,height:18});
  area('bank','Outfall',{x:64,y:47,width:23,height:14},false);
  area('rinse-row','Rinse Row',{x:2,y:57,width:19,height:20});
  area('pier','Riverbus',{x:21,y:62,width:10,height:14});
  area('tram-terminal','Floodline Station',{x:16,y:6,width:18,height:9});
  return {...b.bake(),name:'Floodline',subtitle:'New Meridian · Sector 12',tier:1,region:'kestrel-reach',
    assemblies:[{id:'floodline-car',assembly:'tram-car',at:{x:22,y:7}}],
    anchors:{start:ARRIVAL,arrival:HEADHOUSE,tramPlatform:{x:25,y:10}},
    ambience:{darkness:0.72,tint:'#80b4ef',fog:'#201838',sky:'#091126',weather:['rain','mist'],haze:0.98}};
}

function works(): DistrictLayout {
  const b=blueprint(WORKS,52,46);
  const {paint,put,person,enemy,area}=b;
  // The intake splits round a sunken reservoir. Both service walks
  // meet at the wet well, with a short, clear escape down the middle.
  function chamber(room:string,name:string,x:number,y:number,width:number,height:number,safe=false) {
    paint(x-1,y-1,width+2,height+2,'#');
    paint(x,y,width,height,'.');
    area(room,name,{x,y,width,height},safe);
    put('w1-strip',x+1,y+1);
    put('w1-strip',x+width-2,y+height-2);
  }
  area('reservoir','Reservoir',{x:0,y:0,width:52,height:46},false);
  chamber('threshold','Intake',16,33,20,10,true);
  chamber('west','Filter Gallery',3,16,14,14);
  chamber('east','Turbine Hall',35,16,14,14);
  chamber('vault','Wet Well',15,3,22,13);
  paint(8,9,3,8,'=');
  paint(9,9,7,3,'=');
  paint(40,9,3,8,'=');
  paint(36,9,7,3,'=');
  paint(8,29,3,9,'=');
  paint(9,35,8,3,'=');
  paint(40,29,3,9,'=');
  paint(35,35,8,3,'=');
  paint(24,15,4,19,'=');
  for (const x of [21,30]) for(const y of [18,23,28]) {
    paint(x,y,1,1,'.');
    put('w1-pylon',x,y);
  }
  for(const x of [18,32]) {
    paint(x,5,2,9,'~');
    paint(x,9,2,3,'=');
  }
  paint(22,8,8,1,'!');
  paint(21,37,10,2,'!');
  put('w1-case',16,6);
  put('w1-seal',23,4);
  put('w1-exit',24,40);
  put('w1-west',6,17);
  put('w1-east',43,17);
  put('w1-rack',12,17);
  put('w1-rack',38,17);
  put('w1-case',4,27);
  put('w1-case',47,27);
  put('w1-locker',32,35);
  person('agent-sol',22,35);
  for (const y of [22,26]) {
    enemy('training-drone',9,y);
    enemy('echo-decoy',42,y);
  }
  for(const x of [16,35]) enemy('plated-drone',x,12);
  for(const x of [23,28]) enemy('well-echo',x,11);
  return {...b.bake(),name:'Stillwater Works',subtitle:'MCorp Water · W1',tier:1,region:'kestrel-reach',
    anchors:{arrival:INTAKE},ambience:{darkness:0.76,tint:'#5194c2',fog:'#101633',weather:[],haze:0.85}};
}

// The north crossing points straight at the clinic. The south crossing
// puts you in the middle of the unlicensed trade in patient hardware.
function spill(): DistrictLayout {
  const b = blueprint(SPILL, SPILL_WIDTH, 80);
  const {paint,put,person,area,enemy} = b;
  paint(6,9,49,44,',');
  paint(3,26,11,28,'=');
  paint(13,52,39,14,'%');
  paint(21,65,16,6,'=');
  paint(40,63,8,5,'=');
  paint(9,21,46,3,'^');
  paint(9,43,46,3,'^');
  for(const x of [16,30,45]) paint(x,16,3,44,'^');
  paint(16,56,32,3,'^');
  for(const y of [21,43]) {
    paint(54,y,10,3,'=');
    for(const x of [55,61]) for(const row of [y,y+2]) put('sp-marker',x,row);
    put('sp-routes',53,y+3);
  }
  // The railway runs across the back of the sleeping district.
  paint(4,7,60,2,'T');
  paint(22,5,19,11,'C');
  paint(23,6,17,9,'.');
  paint(23,6,17,1,'C');
  paint(22,7,19,2,'T');
  paint(30,15,3,1,'D');
  for(const x of [22,40]) paint(x,11,1,2,'D');
  put('sp-marker',24,13);
  put('w1-strip',38,13);
  put('sp-routes',33,16);
  person('alarm-kez',29,17);

  // The bunks on the high side are stacked into the disused arches.
  // Cut alleys through the back of each block to the shared kitchens.
  for(const [x,y] of [[7,10],[14,11],[7,25],[21,25],[34,26],[48,26],[5,36],
    [22,37],[13,48],[25,48],[39,49],[17,60],[35,60]] as const) put('sp-bunks',x,y);
  for(const [x,y] of [[8,16],[24,16],[35,16],[20,31],[38,32],[12,37],[49,48],[23,61],[42,60]] as const) put('sp-cages',x,y);
  for(const [x,y] of [[7,30],[11,34],[23,29],[13,41],[39,30],[26,53],[20,64]] as const) put('fl-rack',x,y);
  for(const [x,y] of [[14,24],[19,46],[29,32],[33,41],[28,58],[49,54],[8,47],[15,16],[42,15]] as const) put('sp-marker',x,y);
  for(const [x,y] of [[8,41],[18,29],[33,24],[40,42],[25,55]] as const) put('fl-bike',x,y);
  put('fl-cup',10,20);
  put('fl-eel',12,32);
  put('w1-oven',14,35);
  put('sp-meter',9,29);
  put('sp-meter',24,41);
  put('sp-meter',41,26);
  person('aunt-viv',12,30);
  put('w1-culture',6,48);
  put('w1-culture',8,48);
  put('w1-culture',6,50);
  put('w1-culture',8,50);
  // Cut-price retinal work across the road from a very clean pharmacy.
  paint(34,38,19,5,'P');
  paint(44,38,2,5,'!');
  put('sp-pin',36,39);
  put('sp-loop',48,39);
  person('pin-ro',39,42);
  person('loop-jax',47,42);
  put('sp-night',42,37);
  put('w1-synth',35,46);
  put('w1-locker',37,46);
  put('w1-press',39,46);
  put('sp-routes',33,46);
  put('fl-vend',15,54);
  put('fl-bolt',22,54);
  person('sleeper-nell',43,21);
  paint(42,12,11,8,'.');
  paint(44,19,7,1,'!');
  put('c4-clinic',43,14);
  put('c4-down',44,20);
  put('c4-up',42,39);
  put('sp-marker',42,19);
  put('sp-marker',52,19);
  put('fl-waste',53,15);
  put('fl-waste',53,16);
  put('fl-guide',38,20);
  // Salvage the scrapped sleep monitors out on the live deck.
  for(const [x,y] of [[23,67],[29,69],[32,66],[43,66],[46,64]] as const) put('w1-drone',x,y);
  for(const x of [27,31,35]) put('w1-residue',x,65);
  put('sp-marker',30,64);
  for(const x of [22,36,41,47]) put('fl-waste',x,64);
  enemy('wire-crawler',26,68);
  enemy('patch-jay',44,65);
  area('spill','The Spill',{x:0,y:0,width:64,height:80});
  area('tram-terminal','The Spill',{x:23,y:6,width:17,height:9});
  area('pillows','Pillow Court',{x:5,y:11,width:16,height:31});
  area('cut','The Cut',{x:33,y:34,width:21,height:15});
  area('admissions','C4 Sleep Clinic',{x:41,y:12,width:13,height:12});
  area('drain','Monitor Dump',{x:20,y:63,width:29,height:9},false);
  return {...b.bake(),name:'The Spill',subtitle:'New Meridian · Sector 04',tier:1,region:'kestrel-reach',
    assemblies:[{id:'spill-car',assembly:'tram-car',at:{x:28,y:7}}],
    anchors:{arrival:CLINIC_DOOR,tramPlatform:{x:31,y:10}},
    ambience:{darkness:0.75,tint:'#ba9df3',fog:'#33173c',sky:'#130e29',weather:['rain','mist'],haze:0.94}};
}

// A circuit of three sleep wards surrounds an isolated bed. The middle
// walk runs straight from the bed to the emergency lift, even mid-case.
function sleepClinic(): DistrictLayout {
  const b=blueprint(CLINIC,46,46);
  const {paint,put,enemy,area}=b;
  area('sleep-floor','C4 Sleep Clinic',{x:0,y:0,width:46,height:46},false);
  function room(id:string,name:string,x:number,y:number,width:number,height:number,safe=false) {
    paint(x-1,y-1,width+2,height+2,'#');
    paint(x,y,width,height,'.');
    area(id,name,{x,y,width,height},safe);
    put('sp-marker',x+1,y+1);
    put('sp-marker',x+width-2,y+height-2);
  }
  room('registry','Admissions',12,32,22,10,true);
  room('pulse','1 · Pulse',3,15,12,13);
  room('voice','2 · Voice',13,3,20,9);
  room('sight','3 · Sight',31,15,12,13);
  room('bed-eight','Bed 08',18,16,10,12);
  for(const x of [8,35]){
    paint(x,8,3,8,'=');
    paint(x,27,3,11,'=');
    paint(x===8?8:32,8,6,3,'=');
    paint(x===8?8:33,35,5,3,'=');
  }
  paint(21,11,4,6,'=');
  paint(21,27,4,6,'=');
  paint(20,23,6,1,'!');
  paint(18,39,10,1,'!');
  put('c4-exit',21,40);
  put('c4-register',17,35);
  put('c4-pulse',7,18);
  put('c4-voice',22,5);
  put('c4-sight',36,18);
  put('c4-bed',21,19);
  for(const x of [4,12,32,40]) for(const y of [18,23]) put('c4-pod',x,y);
  for(const x of [17,27]) put('c4-pod',x,5);
  for(const x of [15,30]) put('c4-pod',x,38);
  for(const x of [5,39]) put('w1-residue',x,21);
  for(const x of [10,34]) enemy('c4-orderly',x,24);
  for(const x of [18,27]) enemy('c4-orderly',x,9);
  for(const x of [20,25]) enemy('c4-blink',x,24);
  return {...b.bake(),name:'C4 Sleep Clinic',subtitle:'MCorp Somatics',tier:1,region:'kestrel-reach',
    anchors:{arrival:ADMISSIONS},ambience:{darkness:0.78,tint:'#af9dff',fog:'#170e2a',weather:[],haze:0.7}};
}

export const MERIDIAN_LAYOUTS = [floodline(),spill(),works(),sleepClinic()];
