export const BARE_PARTS = ['head', 'torso', 'arms', 'hands', 'legs', 'feet'] as const;
export type BarePart = (typeof BARE_PARTS)[number];

export const COVERED = [...BARE_PARTS, 'hair', 'jaw'] as const;
export type Covered = (typeof COVERED)[number];
