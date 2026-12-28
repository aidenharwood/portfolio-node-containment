import type { ScreenAnchor } from '../render/gameRenderer.ts';

const OFFSCREEN_MARGIN = 60;

export const onScreen = (anchor: ScreenAnchor | null): boolean =>
  anchor !== null && anchor.visible && anchor.x > -OFFSCREEN_MARGIN && anchor.y > -OFFSCREEN_MARGIN && anchor.x < window.innerWidth + OFFSCREEN_MARGIN && anchor.y < window.innerHeight + OFFSCREEN_MARGIN;
