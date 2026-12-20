import type { TilePoint } from '../../world/geometry.ts';
import type { LevelRecipe } from '../../world/level.ts';
import type { TramLineDefinition, TramStationDefinition } from '../../world/tram.ts';

// The central canal and its two branches are district boundaries. Coordinates
// here are local to a ward. All four are streamed on the same surface.
export const SIZE = 80;
export const CITY_ID = 'calder';
export const WARDS = [
  { id:'calder-central', name:'Central', description:'Civic district', x:0, y:0, site:'09', floor:'site-09', colour:'#4fd8ff', entrance:{x:29,y:20} },
  { id:'glass-mile', name:'Glass Mile', description:'Corporate district', x:1, y:0, site:'16', floor:'vault-16', colour:'#50ffd0', entrance:{x:54,y:20} },
  { id:'kiln-belt', name:'Kiln Belt', description:'Industrial district', x:1, y:1, site:'42', floor:'kiln-42', colour:'#ff8834', entrance:{x:52,y:49} },
  { id:'low-rows', name:'Low Rows', description:'Canalside slums', x:0, y:1, site:'07', floor:'ward-07', colour:'#ff579b', entrance:{x:25,y:50} },
] as const;

export type Ward = typeof WARDS[number];
export const CITY_START = { x:31, y:25 };
export const BELOW_START = { x:21, y:26 };
export const returnPoint = (ward: Ward): TilePoint => ({x:ward.entrance.x+2, y:ward.entrance.y+5});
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

export const floorNames: Record<string,string> = {
  '16':'Site 16 · Escrow Vault', '42':'Site 42 · The Furnace', '07':'Site 07 · Mercy Ward',
};
export const CITY_BASEMENTS: LevelRecipe[] = WARDS.slice(1).map(w => () => ({
  id:w.floor, name:floorNames[w.site]!, kind:'floor', depth:-1, capacity:100,
  spawn:{districtId:w.floor,position:BELOW_START}, districts:[{districtId:w.floor,origin:{x:0,y:0}}], connectors:[],
}));
