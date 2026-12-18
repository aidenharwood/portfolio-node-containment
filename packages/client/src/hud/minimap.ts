import { heightShade, shadeHex } from './heightShade.ts';
import { GAME_CONTENT, mapScenery, pointsOfInterest, type Facing, type MapSceneryKind, type PointOfInterest, type TileLayout, type TilePoint } from '@containment/shared';
import { sceneRasterFor } from '../render/far/farJobs.ts';
import { rasterLayout } from '../render/far/sceneRaster.ts';
import type { WorldState } from '../state/worldState.ts';
import { h } from '../ui/dom.ts';
import type { ClickTone } from './clickIndicator.ts';
import { MAP_CYAN, MAP_PINK, MAP_TILES } from './mapPalette.ts';
import { settingsIcon } from './panelIcons.ts';
import { drawPoiIcon } from './poiIcons.ts';

const BASE_PIXELS_PER_TILE = 7;
const PIXELS_PER_TILE = 4.5;
const WINDOW_TILES = 128;
const WINDOW_SLACK = 24;
const MAP_WIDTH = 256;
const MAP_HEIGHT = 192;
const HALF_WIDTH = MAP_WIDTH / 2;
const HALF_HEIGHT = MAP_HEIGHT / 2;
const EDGE_INSET = 3;
const DESTINATION_STALL_MS = 1500;
const INTERACT_REACH_TILES = 1.5;
const ICON_SIZE = 11;
const RESOURCE_ICON_SIZE = 8;
const DESTINATION_COLORS: Readonly<Record<ClickTone, string>> = { walk: '#ffd23f', interact: '#ff5e3a' };

const SCENERY_COLORS: Readonly<Record<MapSceneryKind, string>> = {
  deck: '#303f63',
  fixture: '#77c7d2',
  obstacle: '#4a5f81',
  loose: '#465175',
};

function paintScenery(context: CanvasRenderingContext2D, kind: MapSceneryKind, position: TilePoint): void {
  const size = BASE_PIXELS_PER_TILE;
  const left = position.x * size;
  const top = position.y * size;
  context.fillStyle = SCENERY_COLORS[kind];
  if (kind === 'deck') context.fillRect(left, top, size, size);
  else if (kind === 'loose') context.fillRect(left + 2, top + 2, size - 4, size - 4);
  else {
    context.fillRect(left + 0.5, top + 0.5, size - 1, size - 1);
    if (kind === 'fixture') {
      context.fillStyle = '#0b1014';
      context.fillRect(left + 2.5, top + 2.5, size - 5, size - 5);
    }
  }
}

function insideMap(x: number, y: number, margin: number): boolean {
  return Math.abs(x) <= HALF_WIDTH - EDGE_INSET - margin && Math.abs(y) <= HALF_HEIGHT - EDGE_INSET - margin;
}

function clampToEdge(x: number, y: number, margin: number): { readonly x: number; readonly y: number; readonly clamped: boolean } {
  const reach = Math.max(Math.abs(x) / (HALF_WIDTH - EDGE_INSET - margin), Math.abs(y) / (HALF_HEIGHT - EDGE_INSET - margin));
  if (reach <= 1) return { x, y, clamped: false };
  return { x: x / reach, y: y / reach, clamped: true };
}

const NORTH_BADGE_HALF = 9;
const NORTH_FONT = '700 12px "Rajdhani", sans-serif';

function drawNorthBadge(context: CanvasRenderingContext2D, x: number, y: number): void {
  context.fillStyle = 'rgba(3, 8, 11, 0.9)';
  context.strokeStyle = MAP_PINK;
  context.lineWidth = 1;
  context.beginPath();
  context.arc(x, y, 8, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = '#ffffff';
  context.font = NORTH_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('N', x, y + 0.5);
}

const FACING_ANGLE: Readonly<Record<Facing, number>> = { north: -Math.PI / 2, east: 0, south: Math.PI / 2, west: Math.PI };

interface MapView {
  readonly centerX: number;
  readonly centerY: number;
  readonly rotation: number;
}

interface MapWindow {
  readonly canvas: HTMLCanvasElement;
  readonly x: number;
  readonly y: number;
}

interface Scenery {
  readonly kind: MapSceneryKind;
  readonly position: TilePoint;
}

const colorCache = new Map<string, readonly [number, number, number]>();

function rgbOf(hex: string): readonly [number, number, number] {
  const known = colorCache.get(hex);
  if (known) return known;
  const value = Number.parseInt(hex.slice(1), 16);
  const rgb = [(value >> 16) & 255, (value >> 8) & 255, value & 255] as const;
  colorCache.set(hex, rgb);
  return rgb;
}

export function paintTileBase(layout: TileLayout, width: number, height: number, pixels: Uint8ClampedArray): void {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const kind = layout.tileAt({ x, y });
      if (kind === 'void') continue;
      const rgb = rgbOf(shadeHex(MAP_TILES[kind], heightShade(layout, x, y)));
      const index = (y * width + x) * 4;
      pixels[index] = rgb[0];
      pixels[index + 1] = rgb[1];
      pixels[index + 2] = rgb[2];
      pixels[index + 3] = 255;
    }
  }
}

interface Destination {
  readonly tile: TilePoint;
  readonly tone: ClickTone;
  readonly setAt: number;
}

export class Minimap {
  readonly element: HTMLElement;
  private readonly canvas = h('canvas', { className: 'minimap-canvas' });
  private readonly title = h('div', { className: 'minimap-title' });
  private readonly world: WorldState;
  private base: HTMLCanvasElement | null = null;
  private window: MapWindow | null = null;
  private scenery: readonly Scenery[] = [];
  private ticket = 0;
  private view: MapView = { centerX: 0, centerY: 0, rotation: 0 };
  private destination: Destination | null = null;
  private points: readonly PointOfInterest[] = [];
  private northBadge: HTMLCanvasElement | null = null;
  private vignette: CanvasGradient | null = null;
  private viewCone: CanvasGradient | null = null;

  constructor(world: WorldState, onSelectTile: (tile: TilePoint, clientX: number, clientY: number) => void, onOpenMap: () => void, onOpenSettings: () => void) {
    this.world = world;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = MAP_WIDTH * ratio;
    this.canvas.height = MAP_HEIGHT * ratio;
    const mapButton = h('button', { className: 'minimap-open-map', type: 'button', title: 'World map (M)', ariaLabel: 'Open the world map', onclick: onOpenMap }, 'Map');
    const settingsButton = h('button', { className: 'minimap-open-map minimap-settings', type: 'button', title: 'Settings', ariaLabel: 'Open settings', onclick: onOpenSettings }, settingsIcon());
    this.element = h('div', { className: 'hud-minimap panel' }, h('div', { className: 'minimap-header' }, this.title, mapButton, settingsButton), h('div', { className: 'minimap-frame' }, this.canvas));
    this.canvas.onclick = (event) => {
      const bounds = this.canvas.getBoundingClientRect();
      const offsetX = ((event.clientX - bounds.left) / bounds.width) * MAP_WIDTH - HALF_WIDTH;
      const offsetY = ((event.clientY - bounds.top) / bounds.height) * MAP_HEIGHT - HALF_HEIGHT;
      if (!insideMap(offsetX, offsetY, 0)) return;
      const cos = Math.cos(-this.view.rotation);
      const sin = Math.sin(-this.view.rotation);
      const mapX = (offsetX * cos - offsetY * sin) / PIXELS_PER_TILE + this.view.centerX;
      const mapY = (offsetX * sin + offsetY * cos) / PIXELS_PER_TILE + this.view.centerY;
      onSelectTile({ x: Math.round(mapX), y: Math.round(mapY) }, event.clientX, event.clientY);
    };
  }

  refreshTitle(): void {
    const name = this.world.currentDistrict()?.name ?? this.world.zone?.definition.name ?? '';
    this.title.textContent = this.world.layer > 1 ? `${name} · L${this.world.layer}` : name;
  }

  setDestination(tile: TilePoint, tone: ClickTone): void {
    this.destination = { tile, tone, setAt: performance.now() };
  }

  rebuild(): void {
    this.destination = null;
    const zone = this.world.zone;
    if (!zone) return;
    this.refreshTitle();
    this.base = null;
    this.window = null;
    this.scenery = mapScenery(zone.definition, GAME_CONTENT.worldObjects);
    this.points = pointsOfInterest(zone.definition, GAME_CONTENT).sort((a, b) => Number(b.kind === 'gathering') - Number(a.kind === 'gathering'));
    const ticket = ++this.ticket;
    const { width, height } = zone.layout;
    void sceneRasterFor(zone.definition, zone.layout).then(
      (raster) => {
        if (ticket !== this.ticket) return;
        const base = document.createElement('canvas');
        base.width = width;
        base.height = height;
        const context = base.getContext('2d') as CanvasRenderingContext2D;
        const image = context.createImageData(width, height);
        paintTileBase(rasterLayout(raster), width, height, image.data);
        context.putImageData(image, 0, 0);
        this.base = base;
      },
      () => undefined,
    );
  }

  private windowAround(base: HTMLCanvasElement, position: TilePoint): MapWindow {
    const centreX = Math.round(position.x);
    const centreY = Math.round(position.y);
    const current = this.window;
    if (current && Math.abs(centreX - (current.x + WINDOW_TILES / 2)) <= WINDOW_SLACK && Math.abs(centreY - (current.y + WINDOW_TILES / 2)) <= WINDOW_SLACK) return current;
    const x = centreX - WINDOW_TILES / 2;
    const y = centreY - WINDOW_TILES / 2;
    const canvas = current?.canvas ?? document.createElement('canvas');
    canvas.width = WINDOW_TILES * BASE_PIXELS_PER_TILE;
    canvas.height = WINDOW_TILES * BASE_PIXELS_PER_TILE;
    const context = canvas.getContext('2d') as CanvasRenderingContext2D;
    context.clearRect(0, 0, canvas.width, canvas.height);
    const left = Math.max(0, x);
    const top = Math.max(0, y);
    const right = Math.min(base.width, x + WINDOW_TILES);
    const bottom = Math.min(base.height, y + WINDOW_TILES);
    context.imageSmoothingEnabled = false;
    if (right > left && bottom > top) context.drawImage(base, left, top, right - left, bottom - top, (left - x) * BASE_PIXELS_PER_TILE, (top - y) * BASE_PIXELS_PER_TILE, (right - left) * BASE_PIXELS_PER_TILE, (bottom - top) * BASE_PIXELS_PER_TILE);
    context.save();
    context.translate(-x * BASE_PIXELS_PER_TILE, -y * BASE_PIXELS_PER_TILE);
    for (const { kind, position: at } of this.scenery) {
      if (at.x >= x - 1 && at.y >= y - 1 && at.x <= x + WINDOW_TILES && at.y <= y + WINDOW_TILES) paintScenery(context, kind, at);
    }
    context.fillStyle = 'rgba(130, 190, 255, 0.12)';
    const step = 8;
    for (let i = 0; i < WINDOW_TILES; i += step) {
      const gridX = Math.ceil(x / step) * step + i;
      const gridY = Math.ceil(y / step) * step + i;
      context.fillRect(gridX * BASE_PIXELS_PER_TILE, y * BASE_PIXELS_PER_TILE, 1, canvas.height);
      context.fillRect(x * BASE_PIXELS_PER_TILE, gridY * BASE_PIXELS_PER_TILE, canvas.width, 1);
    }
    context.restore();
    this.window = { canvas, x, y };
    return this.window;
  }

  render(now: number, cameraHeading: number): void {
    const base = this.base;
    const self = this.world.selfEntity;
    if (!self) return;
    const context = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    const ratio = this.canvas.width / MAP_WIDTH;
    const position = this.world.renderPosition(self, now);
    const forwardAngle = Math.atan2(-Math.cos(cameraHeading), -Math.sin(cameraHeading));
    const rotation = -Math.PI / 2 - forwardAngle;
    this.view = { centerX: position.x, centerY: position.y, rotation };

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.fillStyle = MAP_TILES.void;
    context.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    this.paintWorld(context, base, position, rotation, now, self.id);
    this.paintPointsOfInterest(context, position, rotation);
    this.paintVignette(context);
    this.settleDestination(position, now);
    if (this.destination) this.paintDestination(context, this.destination, position, rotation);
    this.paintViewCone(context);
    this.paintSelfArrow(context, rotation + FACING_ANGLE[self.facing]);
    this.paintNorth(context, rotation);
    this.paintFrame(context);
  }

  private paintWorld(context: CanvasRenderingContext2D, base: HTMLCanvasElement | null, position: TilePoint, rotation: number, now: number, selfId: string): void {
    const scale = PIXELS_PER_TILE / BASE_PIXELS_PER_TILE;
    const pixel = 1 / scale;
    context.save();
    context.translate(HALF_WIDTH, HALF_HEIGHT);
    context.rotate(rotation);
    context.scale(scale, scale);
    context.translate(-(position.x + 0.5) * BASE_PIXELS_PER_TILE, -(position.y + 0.5) * BASE_PIXELS_PER_TILE);
    context.imageSmoothingEnabled = true;
    if (base) {
      const area = this.windowAround(base, position);
      context.drawImage(area.canvas, area.x * BASE_PIXELS_PER_TILE, area.y * BASE_PIXELS_PER_TILE);
    }

    for (const item of this.world.groundItems.values()) {
      const size = 3 * pixel;
      context.fillStyle = item.owned ? '#ffd23f' : '#ff5e3a';
      context.fillRect((item.position.x + 0.5) * BASE_PIXELS_PER_TILE - size / 2, (item.position.y + 0.5) * BASE_PIXELS_PER_TILE - size / 2, size, size);
    }
    context.lineWidth = pixel;
    context.strokeStyle = 'rgba(7, 10, 25, 0.9)';
    for (const entity of this.world.entities.values()) {
      if (entity.id === selfId || entity.dyingAt !== null) continue;
      const point = this.world.renderPosition(entity, now);
      context.fillStyle = entity.kind === 'creature' ? '#ff5e5e' : entity.kind === 'npc' ? '#ffd23f' : '#ffffff';
      context.beginPath();
      context.arc((point.x + 0.5) * BASE_PIXELS_PER_TILE, (point.y + 0.5) * BASE_PIXELS_PER_TILE, 2.4 * pixel, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }
    context.restore();
  }

  private paintPointsOfInterest(context: CanvasRenderingContext2D, position: TilePoint, rotation: number): void {
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    for (const point of this.points) {
      const dx = (point.position.x - position.x) * PIXELS_PER_TILE;
      const dy = (point.position.y - position.y) * PIXELS_PER_TILE;
      const size = point.kind === 'gathering' ? RESOURCE_ICON_SIZE : ICON_SIZE;
      const x = dx * cos - dy * sin;
      const y = dx * sin + dy * cos;
      if (!insideMap(x, y, size / 2)) continue;
      drawPoiIcon(context, point.kind, HALF_WIDTH + x, HALF_HEIGHT + y, size);
    }
  }

  private paintVignette(context: CanvasRenderingContext2D): void {
    if (!this.vignette) {
      this.vignette = context.createRadialGradient(HALF_WIDTH, HALF_HEIGHT, HALF_HEIGHT * 0.6, HALF_WIDTH, HALF_HEIGHT, HALF_WIDTH * 1.4);
      this.vignette.addColorStop(0, 'rgba(7, 10, 25, 0)');
      this.vignette.addColorStop(1, 'rgba(7, 10, 25, 0.75)');
    }
    context.fillStyle = this.vignette;
    context.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  }

  private settleDestination(position: TilePoint, now: number): void {
    const destination = this.destination;
    const self = this.world.selfEntity;
    if (!destination || !self) return;
    const moving = this.world.isMoving(self, now);
    const distance = Math.hypot(position.x - destination.tile.x, position.y - destination.tile.y);
    const reach = destination.tone === 'walk' ? 0.05 : INTERACT_REACH_TILES;
    const arrived = !moving && distance <= reach;
    const stalled = !moving && now - Math.max(destination.setAt, this.world.motionEndsAt(self)) > DESTINATION_STALL_MS;
    if (arrived || stalled) this.destination = null;
  }

  private paintDestination(context: CanvasRenderingContext2D, destination: Destination, position: TilePoint, rotation: number): void {
    const dx = (destination.tile.x - position.x) * PIXELS_PER_TILE;
    const dy = (destination.tile.y - position.y) * PIXELS_PER_TILE;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const { x, y } = clampToEdge(dx * cos - dy * sin, dx * sin + dy * cos, 10);
    const color = DESTINATION_COLORS[destination.tone];
    context.save();
    context.translate(HALF_WIDTH + x, HALF_HEIGHT + y);
    context.fillStyle = 'rgba(0, 0, 0, 0.55)';
    context.beginPath();
    context.ellipse(0, 0, 3.5, 1.6, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#e8f4f8';
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(0, -12);
    context.stroke();
    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = 5;
    context.beginPath();
    context.moveTo(0.6, -12);
    context.lineTo(9, -9);
    context.lineTo(0.6, -6);
    context.closePath();
    context.fill();
    context.restore();
  }

  private paintViewCone(context: CanvasRenderingContext2D): void {
    const reach = HALF_HEIGHT * 0.75;
    if (!this.viewCone) {
      this.viewCone = context.createRadialGradient(HALF_WIDTH, HALF_HEIGHT, 0, HALF_WIDTH, HALF_HEIGHT, reach);
      this.viewCone.addColorStop(0, 'rgba(82, 245, 255, 0.22)');
      this.viewCone.addColorStop(1, 'rgba(82, 245, 255, 0)');
    }
    context.fillStyle = this.viewCone;
    context.beginPath();
    context.moveTo(HALF_WIDTH, HALF_HEIGHT);
    context.arc(HALF_WIDTH, HALF_HEIGHT, reach, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
    context.closePath();
    context.fill();
  }

  private paintSelfArrow(context: CanvasRenderingContext2D, angle: number): void {
    context.save();
    context.translate(HALF_WIDTH, HALF_HEIGHT);
    context.rotate(angle);
    context.beginPath();
    context.moveTo(8, 0);
    context.lineTo(-6, -6);
    context.lineTo(-2.5, 0);
    context.lineTo(-6, 6);
    context.closePath();
    context.lineJoin = 'round';
    context.lineWidth = 2.5;
    context.strokeStyle = '#070a19';
    context.stroke();
    context.fillStyle = MAP_CYAN;
    context.shadowColor = MAP_CYAN;
    context.shadowBlur = 8;
    context.fill();
    context.restore();
  }

  private paintNorth(context: CanvasRenderingContext2D, rotation: number): void {
    const angle = rotation - Math.PI / 2;
    const { x, y } = clampToEdge(Math.cos(angle) * MAP_WIDTH, Math.sin(angle) * MAP_WIDTH, NORTH_BADGE_HALF);
    const badge = this.northBadgeAt(this.canvas.width / MAP_WIDTH);
    if (badge) context.drawImage(badge, HALF_WIDTH + x - NORTH_BADGE_HALF, HALF_HEIGHT + y - NORTH_BADGE_HALF, NORTH_BADGE_HALF * 2, NORTH_BADGE_HALF * 2);
    else drawNorthBadge(context, HALF_WIDTH + x, HALF_HEIGHT + y);
  }

  private northBadgeAt(ratio: number): HTMLCanvasElement | null {
    const size = Math.ceil(NORTH_BADGE_HALF * 2 * ratio);
    if (this.northBadge?.width === size) return this.northBadge;
    if (!document.fonts.check(NORTH_FONT)) return null;
    const badge = document.createElement('canvas');
    badge.width = size;
    badge.height = size;
    const context = badge.getContext('2d') as CanvasRenderingContext2D;
    context.scale(size / (NORTH_BADGE_HALF * 2), size / (NORTH_BADGE_HALF * 2));
    drawNorthBadge(context, NORTH_BADGE_HALF, NORTH_BADGE_HALF);
    this.northBadge = badge;
    return badge;
  }

  private paintFrame(context: CanvasRenderingContext2D): void {
    context.strokeStyle = 'rgba(82, 245, 255, 0.28)';
    context.lineWidth = 1;
    context.strokeRect(0.5, 0.5, MAP_WIDTH - 1, MAP_HEIGHT - 1);
    const arm = 12;
    context.strokeStyle = 'rgba(82, 245, 255, 0.85)';
    context.lineWidth = 2;
    context.beginPath();
    for (const [x, y, sx, sy] of [[1, 1, 1, 1], [MAP_WIDTH - 1, 1, -1, 1], [1, MAP_HEIGHT - 1, 1, -1], [MAP_WIDTH - 1, MAP_HEIGHT - 1, -1, -1]] as const) {
      context.moveTo(x, y + sy * arm);
      context.lineTo(x, y);
      context.lineTo(x + sx * arm, y);
    }
    context.stroke();
  }
}
