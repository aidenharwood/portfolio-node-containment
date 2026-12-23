import type { FitSpace } from './sidePanel.ts';

export interface GridFit {
  readonly columns: number;
  readonly rows: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
}

export function gridFit(space: FitSpace, count: number, columns: number, gap: number, maxCell: number): GridFit {
  const rows = Math.ceil(count / columns);
  return {
    columns,
    rows,
    cellWidth: Math.min(maxCell, (space.width - (columns - 1) * gap) / columns),
    cellHeight: Math.min(maxCell, (space.height - (rows - 1) * gap) / rows),
  };
}

const UI_SCALE_REFERENCE_HEIGHT = 600;
const UI_SCALE_REFERENCE_WIDTH = 960;
const UI_SCALE_CEILING = 1.5;
const COMPACT_UI_SCALE_MAX = 1.1;

export function uiScaleCeiling(viewport: { readonly width: number; readonly height: number }, compact: boolean): number {
  const byHeight = viewport.height / UI_SCALE_REFERENCE_HEIGHT;
  const room = compact ? Math.min(byHeight, COMPACT_UI_SCALE_MAX) : Math.min(byHeight, viewport.width / UI_SCALE_REFERENCE_WIDTH, UI_SCALE_CEILING);
  return Math.max(1, room);
}

// Leave the normal camera clearance on tall phones. On shorter screens, share
// it with the drawer until four rows of items and the panel controls fit.
export function portraitPanelLimit(available: number, scale: number, cameraBand: number): number {
  const normal = (available - cameraBand) / scale;
  const compact = Math.min(300, (available - 120) / scale);
  return Math.max(120, Math.floor(Math.max(normal, compact)));
}
