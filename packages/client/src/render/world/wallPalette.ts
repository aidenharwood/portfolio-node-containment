import type { WallMaterialId } from '@containment/shared';

export interface WallPalette {
  readonly body: number;
  readonly joint: number;
  readonly cap: number;
  readonly plinth: number;
  readonly dado: number;
}

export const WALL_PALETTE = {
  brick: { body: 0x6a4234, joint: 0x5e3d31, cap: 0x7a756d, plinth: 0x3a3734, dado: 0x4a2a28 },
  blockwork: { body: 0x4b5163, joint: 0x3c4152, cap: 0x6e7786, plinth: 0x222539, dado: 0x283f4e },
  cladding: { body: 0x333b51, joint: 0x252c44, cap: 0x454f6b, plinth: 0x161b2d, dado: 0x233749 },
  wall: { body: 0xd5d6ca, joint: 0x929fa1, cap: 0xdde1d6, plinth: 0x192130, dado: 0x293950 },
} as const satisfies Record<WallMaterialId, WallPalette>;

export const FACILITY_WALL = { body: 0x29374b, cap: 0x46546a, kick: 0x0d1421, trim: 0x556879 } as const;

export const ROOF_TRAY = 0x3c4044;

export const INTERIOR_PLASTER = 0x7d766a;

export const HAZARD = { yellow: 0xc99a1c, black: 0x17170f } as const;

export const FACADE_BAND = 0xff8923;

export const TOWER_FACE = {
  plinth: 0x202435,
  shop: 0x101427,
  fascia: 0x16192c,
  sill: 0x49536c,
  mullion: 0x1d2238,
  glass: 0x11152b,
} as const;

export const SHOP_DISPLAY = { reflection: 0x314466, shade: 0.47, silhouette: 0.86 } as const;

export const WALL_FACE = {
  litWindow: 0xffd08a,
  darkWindow: 0x11182a,
  slit: 0x23dcff,
  sill: 0x7c8996,
  band: FACADE_BAND,
} as const;

export const TOWER_GLOWS = [0xffbd72, 0xff893b, 0x48bfff, 0x97e4ff, 0x36d9ff, 0xffba8a, 0xb47aff, 0xff4380, 0x56f4df] as const;
export const TOWER_SIGNS = [0xff1877, 0x00e0ff, 0xff981a, 0xa553ff, 0x2affe4] as const;
export const WINDOW_GLOWS = [0xffba69, 0xffb04e, 0xffa040, WALL_FACE.litWindow, 0xff8440, 0x4ec9ff, 0x19d9ff, 0xff3186, 0xd764ff] as const;
export const ROOFLINE_GLOWS = [0xff1f79, 0x12deff, 0xff9a1a, 0xa044ff] as const;
