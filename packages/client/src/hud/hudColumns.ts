export type HudBlock = 'vitals' | 'objectives' | 'party' | 'minimap';

export interface HudShape {
  readonly compact: boolean;
  readonly landscape: boolean;
  readonly leftWidth: number;
}

export interface HudColumns {
  readonly left: readonly HudBlock[];
  readonly right: readonly HudBlock[];
}

const NARROWEST_OBJECTIVES = 148;

export function hudColumns({ compact, landscape, leftWidth }: HudShape): HudColumns {
  if (!compact) return { left: ['vitals', 'objectives', 'party'], right: ['minimap'] };
  if (landscape) return { left: ['objectives'], right: ['minimap', 'party'] };
  if (leftWidth < NARROWEST_OBJECTIVES) return { left: ['party'], right: ['minimap', 'objectives'] };
  return { left: ['objectives', 'party'], right: ['minimap'] };
}
