import { GREENWAY, WORKS, WELL, HEADHOUSE, INTAKE } from '../../packages/shared/src/content/span/meridian.ts';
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
    for (const [y,row] of ground.entries()) {
      for (let x=0; x<width;) {
        let end=x+1;
        while (end<width && row[end]===row[x]) end++;
        steps.push({kind:'patch',rect:{x,y,width:end-x,height:1},tile:MAP_LEGEND[row[x]!]!});
        x=end;
      }
    }
    return {id, size:{width,height},steps,objects,creatures,npcs,areas,lights:[],tiles:[],decals:[],setPieces:[],furnish:{},
      dressing:Object.fromEntries(areas.map(a=>[a.room, a.room==='pier' ? {theme:'canteen' as const,also:['street' as const],people:0} : {theme:'street' as const,people:0}])),
      recovery:{districtId:GREENWAY,anchor:'start'},assemblies:[]};
  }
  return {objects,paint,ground,put,person,enemy,area,bake};
}

function alderwick(): DistrictLayout {
  const b = blueprint(GREENWAY,96,80);
  const {paint,put,person,enemy,area} = b;
  const grass = '"', dirt = '`';
  // Meandering estuary, narrowing into two crossings. The green lane
  // runs all the way round the river so the player can always take a detour.
  for (let y=3; y<=73; y++) {
    const bank = Math.round(48+3*Math.sin(y/5)+1.5*Math.cos(y/3));
    const head = Math.round(Math.max(0,13-y)**1.4 + Math.max(0,y-63)**1.5);
    const left = 4+head+Math.round(2*Math.sin(y/4));
    const right = 91-head-Math.round(2*Math.cos(y/6));
    const gap = 5+Math.max(0,y-55);
    paint(left,y,bank-left,1,grass);
    if (right>bank+gap) paint(bank+gap,y,right-bank-gap,1,grass);
  }
  paint(50,51,1,1,'w');
  function path(...points:[number,number][]) {
    for (let i=1; i<points.length; i++) {
      const [a,b] = points[i-1]!, [c,d] = points[i]!;
      const n = Math.max(Math.abs(a-c),Math.abs(b-d));
      for(let j=0;j<=n;j++) paint(Math.round(a+(c-a)*j/n)-1,Math.round(b+(d-b)*j/n)-1,3,3,dirt);
    }
  }
  path([25,68],[24,58],[26,49],[26,39],[22,29],[24,20],[36,20],[45,21]);
  path([10,43],[19,43],[26,44],[34,47],[43,47],[58,47],[69,43],[76,35],[71,26],[71,21],[58,21]);
  path([25,54],[14,56],[12,49],[11,43],[12,34],[23,29]);
  path([35,47],[38,39],[34,34],[25,35]);
  path([69,43],[75,51],[80,54],[76,61],[64,57],[61,48]);
  for (const [x,y,w] of [[44,20,15],[44,46,11]] as const) paint(x,y,w,3,'-');
  paint(19,38,15,10,'P');
  paint(22,64,7,12,'-');
  paint(65,13,13,9,'=');
  paint(68,18,7,2,'!');
  // A roofed well at the junction. Workshop to the east, shop to the west.
  put('well-bell',25,39);
  person('dr-nia',23,42);
  put('croft',16,35);
  put('inn',11,43);
  put('awning',17,45);
  person('logistics-uma',19,48);
  put('w1-oven',16,48);
  put('w1-locker',21,46);
  put('w1-orders',23,46);
  put('forge',31,35);
  put('w1-furnace',31,39);
  put('w1-press',33,39);
  put('w1-synth',35,39);
  person('tech-bo',31,41);
  put('waypost',28,45);
  put('well-line',28,40);
  put('ferry',24,72);
  put('waypost',23,63);
  put('croft',28,55);
  // Twelve metered properties, including the inn, mill and forge.
  put('croft',31,61);
  put('croft',7,54);
  put('croft',14,11);
  put('croft',29,12);
  put('croft',36,15);
  path([13,15],[22,15],[24,20]);
  path([24,16],[31,16],[33,19]);
  path([24,59],[29,60],[29,64]);
  path([10,58],[14,56]);
  // Stone dykes flank the smithy, with a gap where the crops come in.
  for(const x of [27,28,29,33,34,35,36]) put('field-wall',x,33);
  for(const y of [30,31,32,33,34,35]) put('hedgerow',14,y);
  for(const x of [13,14,15,16,17,18]) put('hedgerow',x,52);
  for(const x of [32,33,34,35]) put('field-wall',x,58);
  for(const [x,y] of [[24,21],[26,26],[19,30],[27,37],[11,39],[38,44],[35,52],[37,54],[31,52],[29,51],[19,50],[22,52],[15,46],[10,37],[18,39],[15,55],[9,42],[44,42]] as const) put('wildflowers',x,y);
  for(const [x,y] of [[12,29],[17,29],[21,28],[37,30],[7,37],[40,58],[37,61],[20,63],[35,55],[43,49],[42,55],[15,33],[30,19],[35,20]] as const) put('alder',x,y);
  put('croft',15,58);
  put('croft',8,31);
  put('mill',31,22);
  put('waypost',39,22);
  put('waypost',57,45);
  put('pump-house',68,14);
  put('return-line',66,20);
  for (const x of [64,78]) for (const y of [13,20]) put('w1-pylon',x,y);
  for (const [x,y] of [[39,35],[42,32],[40,31],[76,54],[81,57]] as const) put('w1-drone',x,y);
  for (const [x,y] of [[39,40],[41,42],[38,28],[61,29],[67,51]] as const) put('w1-residue',x,y);
  for(const x of [28,31,34]) {
    paint(x,28,2,4,':');
    for (const y of [28,31]) put('w1-culture',x,y);
  }
  put('waypost',78,52);
  put('scald-sample',83,48);
  for(const [x,y] of [[82,47],[80,44],[79,45],[86,49],[67,55],[68,56],[74,50]] as const) put('glass-crystals',x,y);
  for(const [x,y] of [[38,36],[41,33],[42,30],[42,37],[40,43],[37,38]] as const) put('scrap-mound',x,y);
  for (const x of [11,15,19]) for (const y of [17,21,25]) put('salt-apple',x,y);
  for (const x of [10,13,16,19]) put('hedgerow',x,27);
  for (const x of [30,34,38]) put('field-wall',x,51);
  for (const x of [28,37]) put('hay-bale',x,24);
  for (const [x,y] of [[15,41],[20,51],[32,49],[35,43],[29,36],[21,33],[22,54],[40,45],[59,19],[70,30],[32,60],[14,51]] as const) put('alder',x,y);
  for (const [x,y] of [[24,40],[29,43],[22,39],[32,45],[17,50],[21,49],[28,53],[33,50],[30,42],[36,37],[18,42],[22,37],[16,40],[13,39]] as const) put('wildflowers',x,y);
  // Seeded copses, open clearings and a dead bank downstream of the pumps.
  for (let y=5;y<70;y+=3) for (let x=6;x<90;x+=3) {
    const hash = (x*139+y*73+x*y*17)%101;
    const a=x+hash%2, c=y+(hash>>2)%2;
    if(b.ground[c]![a]!==grass || hash<17) continue;
    if(a<45 && c>14 && c<64 || a>60 && c<24 || a>58 && c>42 && c<61) continue;
    if(b.objects.some(o=>o.object==='croft' ? a>=o.at.x-1 && a<=o.at.x+5 && c>=o.at.y-1 && c<=o.at.y+4
      : Math.abs(o.at.x-a)<3 && Math.abs(o.at.y-c)<3)) continue;
    put(hash<25?'wildflowers':hash<34?'boulder':hash<42?'bush':c<17?'fir':a>60?'dead-tree':'alder',a,c);
  }
  enemy('lawn-rat',13,19);
  enemy('lawn-rat',17,23);
  enemy('courtyard-gull',41,18);
  enemy('seam-boar',72,52);
  enemy('seam-boar',79,49);
  area('parish','Alderwick Parish',{x:0,y:0,width:96,height:80});
  area('green','Alderwick Green',{x:7,y:33,width:30,height:24});
  area('orchard','Bell Orchard',{x:8,y:14,width:35,height:19},false);
  area('boundary','Stillwater Headworks',{x:61,y:9,width:20,height:17});
  area('bank','The Scald',{x:63,y:47,width:23,height:14},false);
  area('pier','Ferry Pier',{x:21,y:62,width:9,height:14});
  return {...b.bake(),name:'Alderwick',subtitle:'New Meridian',tier:1,region:'kestrel-reach',
    anchors:{start:WELL,arrival:HEADHOUSE},
    ambience:{darkness:0.12,tint:'#ffe6bd',fog:'#aacfd0',sky:'#95cfe3',weather:[],haze:0.42}};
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

export const MERIDIAN_LAYOUTS = [alderwick(),works()];
