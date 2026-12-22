import type { Extra, Lamp, RoomPlan } from './building.ts';

export const WARM: Lamp = ['#ffc48a', 0.9, 5];
export const COOL: Lamp = ['#9fdcff', 0.85, 5];
export const COLD: Lamp = ['#d8f0ff', 1, 7];
export const ROSE: Lamp = ['#ff7ab0', 0.85, 5];
export const AMBER: Lamp = ['#ffb45a', 0.9, 5.5];
export const GREEN: Lamp = ['#a8ffe0', 1, 6];
export const VIOLET: Lamp = ['#b48aff', 0.8, 5.5];
export const FAILING: Lamp = ['#ff6a4a', 0.55, 4.5];
export const ALARM: Lamp = ['#ff3d5a', 0.7, 6];

export const TANK: Extra = { object: 'water-tank', stance: 'free' };
export const LOFT: Extra = { object: 'pigeon-loft', stance: 'free' };
export const CAPSULE: Extra = { object: 'capsule-bunk', stance: 'backed' };
export const counterFacing = (facing: 'north' | 'south' | 'east' | 'west'): Extra => ({ object: 'counter', stance: 'free', facing });

export const home = (id: string, light: Lamp, also?: RoomPlan['also']): RoomPlan => ({ id, floor: 'boards', theme: 'home', light, ...(also ? { also } : {}) });
export const hall = (name: string, light: Lamp): RoomPlan => ({ floor: 'carpet', theme: 'home', also: ['civic'], name, light, whole: true });
export const condemned = (name: string): RoomPlan => ({ floor: 'plating', theme: 'home', also: ['camp'], name, hostile: true, light: FAILING, whole: true });
export const roof = (name: string, hostile = true): RoomPlan => ({ floor: 'concrete', theme: 'garden', also: ['street', 'home', 'works'], name, hostile });
export const balcony = (id: string): RoomPlan => ({ id, floor: 'grate', theme: 'street', also: ['home'] });
