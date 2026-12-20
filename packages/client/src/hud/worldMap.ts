import { FacilityRoute, hasStreetPlan } from '../state/facilityRoute.ts';
import { guidanceGoals, guidanceScene } from '../state/guidanceGoals.ts';
import { facilityPoints, facilityTile, paintFacilityRoute } from './facilityMap.ts';
import { MAP_AMBER, MAP_CYAN, MAP_TILES } from './mapPalette.ts';
import { heightShade, shadeHex } from './heightShade.ts';
import {
  CLIENT_REALM,
  CALDER_WARDS,
  CITY_ID,
  tramLineBetween,
  innermostArea,
  countItem,
  trackedQuest,
  GAME_CONTENT,
  salvageGuide,
  linesThrough,
  objectiveDistricts,
  objectFootprintTiles,
  POINT_OF_INTEREST_KINDS,
  pointsOfInterest,
  stationAt,
  TILE_KINDS,
  TRAM_BOARDING_TICKS,
  tramBoardingRefusal,
  tramRideTicks,
  tramStops,
  type DistrictId,
  type LevelId,
  type PointOfInterest,
  type PointOfInterestKind,
  type ResolvedLevel,
  type TilePoint,
  type TramStation,
  type TramStationId,
} from '@containment/shared';
import type { GameConnection } from '../net/gameConnection.ts';
import type { GuidanceTracking } from '../state/guidanceTracking.ts';
import type { WorldState } from '../state/worldState.ts';
import { h, replaceChildren } from '../ui/dom.ts';
import { isCompactLayout } from '../ui/viewport.ts';
import { districtLabels, regionLabels, type DistrictLabel, type RegionLabel } from './mapLabels.ts';
import { readySceneRaster, sceneRasterFor } from '../render/far/farJobs.ts';
import { rasterLayout } from '../render/far/sceneRaster.ts';
import { drawPoiIcon, poiLegend } from './poiIcons.ts';

const MAP_PADDING = 24;
const MOUSE_HIT_RADIUS = 14;
const TOUCH_HIT_RADIUS = 24;
const TAP_SLOP = 8;
const MAX_SCALE = 28;
const READABLE_SCALE = 5;
const ZOOM_STEP = 1.4;
const ICON_SIZE = 18;
const RESOURCE_ICON_SIZE = 13;
const ICON_LABEL_SCALE = 10;

type MapMode = 'map' | 'transit';

interface StationHit {
  readonly station: TramStation;
  readonly x: number;
  readonly y: number;
}

interface MapFrame {
  readonly scale: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

interface MapView {
  fitFacility: boolean;
  scale: number;
  centreX: number;
  centreY: number;
}

interface PointerTrack {
  x: number;
  y: number;
  readonly startX: number;
  readonly startY: number;
}

const SALVAGE_GUIDE = salvageGuide(GAME_CONTENT);

const levelOrder = (a: ResolvedLevel, b: ResolvedLevel): number =>
  (a.definition.kind === b.definition.kind ? 0 : a.definition.kind === 'floor' ? -1 : 1) || b.definition.depth - a.definition.depth;

const levelDepthLabel = (level: ResolvedLevel): string => (level.definition.kind === 'pocket' ? 'Pocket' : `Level ${level.definition.depth}`);

export class WorldMap {
  readonly facilityRoute = new FacilityRoute();
  readonly element = h('section', { className: 'world-map', hidden: true, role: 'dialog', ariaLabel: 'World map' });
  private readonly canvas = h('canvas', { className: 'world-map-canvas' });
  private legendOpen = !isCompactLayout() && window.innerHeight >= 800;
  private readonly connection: GameConnection;
  private readonly world: WorldState;
  private readonly questTracking: GuidanceTracking;
  private readonly unsubscribers: (() => void)[];
  private readonly pointers = new Map<number, PointerTrack>();
  private readonly resizeObserver: ResizeObserver;
  private open = false;
  private mode: MapMode = 'map';
  private shownLevelId: LevelId | null = null;
  private openedAtStationId: TramStationId | null = null;
  private stationHits: StationHit[] = [];
  private sectorLabels: { x: number; y: number; width: number; centre: TilePoint }[] = [];
  private view: MapView | null = null;
  private pinching = false;
  private pinchDistance: number | null = null;
  private lastPointerType = 'mouse';
  private paintQueued = false;
  private readonly levelPoints = new Map<LevelId, readonly PointOfInterest[]>();
  private readonly levelLabels = new Map<LevelId, { readonly districts: readonly DistrictLabel[]; readonly regions: readonly RegionLabel[] }>();
  private tileCache: { readonly key: string; readonly image: HTMLCanvasElement } | null = null;

  constructor(connection: GameConnection, world: WorldState, questTracking: GuidanceTracking) {
    this.connection = connection;
    this.world = world;
    this.questTracking = questTracking;
    this.canvas.addEventListener('pointerdown', (event) => this.pointerDown(event));
    this.canvas.addEventListener('pointermove', (event) => this.pointerMove(event));
    this.canvas.addEventListener('pointerup', (event) => this.pointerUp(event));
    this.canvas.addEventListener('pointercancel', (event) => this.pointers.delete(event.pointerId));
    this.canvas.addEventListener('wheel', (event) => this.wheel(event), { passive: false });
    this.resizeObserver = new ResizeObserver(() => this.queuePaint());
    this.resizeObserver.observe(this.canvas);
    this.unsubscribers = [
      connection.on('tram.mapOpened', ({ stationId }) => this.show('transit', stationId)),
      connection.on('tram.departed', () => this.hide()),
      world.on('selfChanged', () => this.render()),
      world.on('zoneChanged', () => {
        this.facilityRoute.clear();
        this.hide();
      }),
    ];
    questTracking.onChange(() => {
      this.facilityRoute.clear();
      this.render();
    });
  }

  get isOpen(): boolean {
    return this.open;
  }

  toggle(): void {
    if (this.open) this.hide();
    else this.show('map', null);
  }

  requestClose(): void {
    this.hide();
  }

  dispose(): void {
    this.resizeObserver.disconnect();
    this.unsubscribers.forEach((unsubscribe) => unsubscribe());
  }

  private show(mode: MapMode, stationId: TramStationId | null): void {
    this.open = true;
    this.mode = mode;
    this.openedAtStationId = stationId;
    this.shownLevelId = this.world.zone?.definition.id ?? null;
    this.view = null;
    this.element.hidden = false;
    this.element.classList.toggle('transit', mode === 'transit');
    this.render();
  }

  private hide(): void {
    this.open = false;
    this.element.hidden = true;
    this.pointers.clear();
  }

  private knows(stationId: TramStationId): boolean {
    return this.world.self?.discoveredStations.includes(stationId) ?? false;
  }

  private boardingStation(): TramStation | undefined {
    const zone = this.world.zone;
    const self = this.world.selfEntity;
    if (!zone || !self) return undefined;
    const station = stationAt(GAME_CONTENT.tram, zone.definition.id, self.to);
    return station && (this.knows(station.id) || station.id === this.openedAtStationId) ? station : undefined;
  }

  private visibleLevels(): ResolvedLevel[] {
    return [...GAME_CONTENT.levels.values()].sort(levelOrder);
  }

  private objectiveDistrictIds(): Set<DistrictId> {
    const self = this.world.self;
    if (!self) return new Set();
    const resourceId = this.questTracking.resourceId;
    if (resourceId) {
      const locations = SALVAGE_GUIDE.find((entry) => entry.objectId === resourceId)?.locations ?? [];
      return new Set(locations.flatMap((location) => (location.districtId ? [location.districtId] : [])));
    }
    const quest = trackedQuest(self.quests, GAME_CONTENT.quests, this.questTracking.questId, GAME_CONTENT.npcs);
    const holds = (itemId: string): boolean => countItem(self.inventory, itemId) > 0 || Object.values(self.equipment).some((worn) => worn === itemId);
    return quest ? objectiveDistricts(quest.objectives, GAME_CONTENT, holds) : new Set();
  }

  private shownLevel(): ResolvedLevel | undefined {
    return this.visibleLevels().find((level) => level.id === this.shownLevelId) ?? this.world.zone?.definition;
  }

  private render(): void {
    if (!this.open || !this.world.self) return;
    const shown = this.shownLevel();
    if (!shown) return;
    this.shownLevelId = shown.id;
    const objectives = this.objectiveDistrictIds();
    const boarding = this.boardingStation();
    const transit = this.mode === 'transit';
    const facility = !transit && hasStreetPlan(shown.id) && this.world.zone?.definition.id === shown.id;
    const hint = facility ? (isCompactLayout() ? 'Tap for directions · Pinch to zoom' : 'Click for directions · Scroll to zoom')
      : transit && boarding ? `On the platform at ${boarding.name}` : 'Drag to pan, pinch or scroll to zoom';

    replaceChildren(
      this.element,
      h('header', { className: 'world-map-bar' },
        h('div', { className: 'world-map-title' },
          h('h3', {}, CLIENT_REALM === 'breakwater' ? (transit ? 'Breakwater Transit' : 'Breakwater') : (transit ? 'Span Transit' : 'The Span')),
          h('p', { className: 'world-map-hint' }, hint),
        ),
        this.levelPicker(shown, objectives),
        h('button', { className: 'dialogue-close world-map-close', type: 'button', ariaLabel: 'Close map', onclick: () => this.hide() }, '×'),
      ),
      h('div', { className: 'world-map-body' },
        h('div', { className: hasStreetPlan(shown.id) ? 'world-map-frame facility' : 'world-map-frame' },
          this.canvas,
          h('div', { className: 'world-map-zoom' },
            h('button', { type: 'button', ariaLabel: 'Zoom in', onclick: () => this.zoomBy(ZOOM_STEP) }, '+'),
            h('button', { type: 'button', ariaLabel: 'Zoom out', onclick: () => this.zoomBy(1 / ZOOM_STEP) }, '−'),
            h('button', { type: 'button', ariaLabel: 'Centre on you', title: 'Centre on you', onclick: () => this.recentre() }, '◎'),
          ),
          transit && shown.id === CITY_ID ? null : this.legend(shown),
        ),
        transit ? this.destinationList(boarding) : null,
      ),
      facility ? this.facilityBar(shown) : null,
    );
    this.queuePaint();
  }

  private facilityBar(level: ResolvedLevel): HTMLElement {
    const route = this.facilityRoute.current(this.world.zone, this.world.selfEntity?.to);
    if (!route && level.id === CITY_ID) return h('div', { className: 'facility-key' },
      h('span', {}, 'Select a district for its lift'), h('span', {}, '◆ Objective'),
    );
    if (!route) return h('div', { className: 'facility-key' },
      h('span', {}, 'Safe sector'), h('span', {}, 'Hostile sector'), h('span', {}, '◆ Objective'),
    );
    const area = innermostArea(level.areas, route.at(-1)!);
    const name = area?.id === 'intake' ? 'Intake' : area?.name ?? level.name;
    return h('div', { className: 'facility-key' },
      h('span', { role: 'status' }, `${name} · ${route.length - 1} ${route.length === 2 ? 'step' : 'steps'}`),
      h('button', { type: 'button', onclick: () => {
        this.facilityRoute.clear();
        this.render();
      } }, 'Clear'),
      h('button', { type: 'button', onclick: () => this.hide() }, 'Follow'),
    );
  }

  private pointsOn(level: ResolvedLevel): readonly PointOfInterest[] {
    const cached = this.levelPoints.get(level.id);
    if (cached) return cached;
    const points = pointsOfInterest(level, GAME_CONTENT)
      .map((point) => (point.kind === 'tram' ? { ...point, name: stationAt(GAME_CONTENT.tram, level.id, point.position)?.name ?? point.name } : point))
      .sort((a, b) => Number(b.kind === 'gathering') - Number(a.kind === 'gathering'));
    this.levelPoints.set(level.id, points);
    return points;
  }

  private legend(level: ResolvedLevel): HTMLElement | null {
    const kinds = this.legendKinds(level);
    if (kinds.length === 0) return null;
    const legend = h('details', { className: 'map-legend-toggle', open: this.legendOpen },
      h('summary', {}, 'Legend'),
      poiLegend(kinds),
    );
    legend.addEventListener('toggle', () => {
      this.legendOpen = legend.open;
    });
    return legend;
  }

  private legendKinds(level: ResolvedLevel): PointOfInterestKind[] {
    const present = new Set(this.pointsOn(level).map((point) => point.kind));
    return POINT_OF_INTEREST_KINDS.filter((kind) => present.has(kind));
  }

  private levelOptions(shown: ResolvedLevel, objectives: ReadonlySet<DistrictId>): HTMLElement[] {
    return this.visibleLevels().map((level) => {
      const hasObjective = level.districts.some(({ districtId }) => objectives.has(districtId));
      return h('option', { value: level.id, selected: level.id === shown.id },
        `${level.name} · ${levelDepthLabel(level)}${hasObjective ? ' · ◆ objective' : ''}`,
      );
    });
  }

  private levelPicker(shown: ResolvedLevel, objectives: ReadonlySet<DistrictId>): HTMLElement {
    const select = h('select', {
      className: 'world-map-level',
      ariaLabel: 'Level',
      onchange: () => {
        this.shownLevelId = select.value;
        this.view = null;
        this.render();
      },
    },
      ...this.levelOptions(shown, objectives),
    );
    return h('label', { className: 'world-map-level-field' }, h('span', { className: 'eyebrow' }, 'Level'), select);
  }

  private destinationList(boarding: TramStation | undefined): HTMLElement {
    const network = GAME_CONTENT.tram;
    const seconds = (stops: number) => Math.round(((TRAM_BOARDING_TICKS + tramRideTicks(stops)) * this.world.tickMs) / 1000);
    return h('aside', { className: 'world-map-lines', ariaLabel: 'Destinations' },
      h('p', { className: 'eyebrow' }, boarding ? 'Choose a destination' : 'Stand on a platform to ride'),
      ...(boarding ? linesThrough(network, boarding.id) : []).map((line) =>
        h('section', { className: 'world-map-line', style: { '--line-color': line.color } },
          h('h4', {}, line.name),
          h('ol', {},
            ...line.stations.filter(id => boarding?.levelId !== CITY_ID || (id === boarding.id
              ? line.id === boarding.lineIds[0]
              : tramLineBetween(network, boarding.id, id)?.id === line.id)).map((stationId) => {
              const station = network.stations.get(stationId);
              if (!station) return null;
              if (!this.knows(stationId)) return h('li', { className: 'world-map-stop unknown' }, 'Undiscovered stop');
              const here = boarding?.id === stationId;
              const refusal = tramBoardingRefusal(network, { origin: boarding, destinationId: stationId, knowsStation: (id) => this.knows(id) });
              const stops = boarding ? tramStops(network, boarding.id, stationId) : null;
              const detail = here ? 'You are here' : stops !== null ? `${stops} ${stops === 1 ? 'stop' : 'stops'} · about ${seconds(stops)}s` : levelName(station.levelId);
              return h('li', { className: `world-map-stop${here ? ' here' : ''}` },
                h('button', {
                  type: 'button',
                  className: 'world-map-stop-button',
                  disabled: refusal !== null,
                  title: refusal ?? `Ride to ${station.name}`,
                  onclick: () => this.board(stationId),
                  onpointerenter: () => this.focusStation(station, false),
                  onfocus: () => this.focusStation(station, false),
                },
                  h('span', { className: 'world-map-stop-name' }, station.name),
                  h('span', { className: 'world-map-stop-detail' }, detail),
                  refusal === null && !here ? h('span', { className: 'world-map-stop-ride' }, 'Ride') : null,
                ),
              );
            }),
          ),
        ),
      ),
    );
  }

  private focusStation(station: TramStation, force: boolean): void {
    if (station.levelId !== this.shownLevelId && !force) return;
    if (station.levelId !== this.shownLevelId) {
      this.shownLevelId = station.levelId;
      this.view = null;
      this.render();
    }
    const view = this.currentView();
    if (!view) return;
    view.centreX = station.platformPoint.x + 0.5;
    view.centreY = station.platformPoint.y + 0.5;
    this.queuePaint();
  }

  private board(stationId: TramStationId): void {
    this.connection.send({ type: 'tram.board', destinationStationId: stationId });
    this.hide();
  }

  private fitScale(level: ResolvedLevel): number {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const padding = hasStreetPlan(level.id) ? 14 : MAP_PADDING;
    return Math.max(0.5, Math.min((width - padding * 2) / level.scene.width, (height - padding * 2) / level.scene.height));
  }

  private currentView(): MapView | null {
    const level = this.shownLevel();
    if (!level || this.canvas.clientWidth === 0) return null;
    if (this.view) return this.view;
    const fit = this.fitScale(level);
    const self = this.world.selfEntity;
    const onLevel = self && this.world.zone?.definition.id === level.id;
    const scale = Math.min(MAX_SCALE, hasStreetPlan(level.id) ? fit : Math.max(fit, READABLE_SCALE));
    const zoomed = scale > fit;
    this.view = {
      fitFacility: hasStreetPlan(level.id),
      scale,
      centreX: zoomed && onLevel ? self.to.x + 0.5 : level.scene.width / 2,
      centreY: zoomed && onLevel ? self.to.y + 0.5 : level.scene.height / 2,
    };
    return this.view;
  }

  private clampView(view: MapView, level: ResolvedLevel): void {
    const fit = this.fitScale(level);
    if (view.fitFacility) {
      view.scale = Math.min(fit, MAX_SCALE);
      view.centreX = level.scene.width / 2;
      view.centreY = level.scene.height / 2;
      return;
    }
    view.scale = Math.min(MAX_SCALE, Math.max(fit, view.scale));
    const halfWidth = (this.canvas.clientWidth / 2 - MAP_PADDING) / view.scale;
    const halfHeight = (this.canvas.clientHeight / 2 - MAP_PADDING) / view.scale;
    const { width, height } = level.scene;
    view.centreX = width <= 2 * halfWidth ? width / 2 : Math.min(width - halfWidth, Math.max(halfWidth, view.centreX));
    view.centreY = height <= 2 * halfHeight ? height / 2 : Math.min(height - halfHeight, Math.max(halfHeight, view.centreY));
  }

  private frameOf(view: MapView): MapFrame {
    return {
      scale: view.scale,
      offsetX: this.canvas.clientWidth / 2 - view.centreX * view.scale,
      offsetY: this.canvas.clientHeight / 2 - view.centreY * view.scale,
    };
  }

  private zoomBy(factor: number, anchorX = this.canvas.clientWidth / 2, anchorY = this.canvas.clientHeight / 2): void {
    const view = this.currentView();
    const level = this.shownLevel();
    if (!view || !level) return;
    const frame = this.frameOf(view);
    const tileX = (anchorX - frame.offsetX) / frame.scale;
    const tileY = (anchorY - frame.offsetY) / frame.scale;
    view.scale *= factor;
    view.fitFacility = hasStreetPlan(level.id) && view.scale <= this.fitScale(level);
    this.clampView(view, level);
    view.centreX = tileX - (anchorX - this.canvas.clientWidth / 2) / view.scale;
    view.centreY = tileY - (anchorY - this.canvas.clientHeight / 2) / view.scale;
    this.clampView(view, level);
    this.queuePaint();
  }

  private recentre(): void {
    const self = this.world.selfEntity;
    const zone = this.world.zone;
    if (!self || !zone) return;
    if (this.shownLevelId !== zone.definition.id) {
      this.shownLevelId = zone.definition.id;
      this.view = null;
      this.render();
    }
    const view = this.currentView();
    if (!view) return;
    view.fitFacility = false;
    view.scale = Math.max(view.scale, READABLE_SCALE * 1.6);
    view.centreX = self.to.x + 0.5;
    view.centreY = self.to.y + 0.5;
    this.clampView(view, zone.definition);
    this.queuePaint();
  }

  private localPoint(event: PointerEvent | WheelEvent): { x: number; y: number } {
    const bounds = this.canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  private pointerDown(event: PointerEvent): void {
    this.lastPointerType = event.pointerType;
    const point = this.localPoint(event);
    this.canvas.setPointerCapture(event.pointerId);
    this.pinching = this.pointers.size > 0;
    this.pointers.set(event.pointerId, { ...point, startX: point.x, startY: point.y });
    this.pinchDistance = this.pointers.size === 2 ? this.spread() : null;
  }

  private pointerMove(event: PointerEvent): void {
    const track = this.pointers.get(event.pointerId);
    const view = this.currentView();
    const level = this.shownLevel();
    if (!track || !view || !level) return;
    const point = this.localPoint(event);
    const dx = point.x - track.x;
    const dy = point.y - track.y;
    track.x = point.x;
    track.y = point.y;
    if (this.pointers.size >= 2) {
      const spread = this.spread();
      if (this.pinchDistance && spread > 0) {
        const [a, b] = [...this.pointers.values()] as [PointerTrack, PointerTrack];
        this.zoomBy(spread / this.pinchDistance, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
      this.pinchDistance = spread;
      view.centreX -= dx / view.scale / 2;
      view.centreY -= dy / view.scale / 2;
    } else {
      view.centreX -= dx / view.scale;
      view.centreY -= dy / view.scale;
    }
    this.clampView(view, level);
    this.queuePaint();
  }

  private pointerUp(event: PointerEvent): void {
    const track = this.pointers.get(event.pointerId);
    const wasSingle = this.pointers.size === 1;
    this.pointers.delete(event.pointerId);
    this.pinchDistance = null;
    if (!track || !wasSingle || this.pinching) return;
    if (Math.hypot(track.x - track.startX, track.y - track.startY) > TAP_SLOP) return;
    this.tapAt(track.x, track.y);
  }

  private spread(): number {
    const [a, b] = [...this.pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  private wheel(event: WheelEvent): void {
    event.preventDefault();
    const point = this.localPoint(event);
    this.zoomBy(event.deltaY < 0 ? 1.15 : 1 / 1.15, point.x, point.y);
  }

  private tapAt(x: number, y: number): void {
    if (this.mode !== 'transit') {
      const zone = this.world.zone;
      const from = this.world.selfEntity?.to;
      const view = this.currentView();
      if (!zone || !hasStreetPlan(zone.definition.id) || this.shownLevelId !== zone.definition.id || !view || !from) return;
      const frame = this.frameOf(view);
      // Sector labels sit on the boundary, often over a wall or a coolant channel.
      const label = this.sectorLabels.find(hit => Math.abs(x - hit.x) <= hit.width / 2 && Math.abs(y - hit.y) <= (zone.definition.id === CITY_ID ? 16 : 8));
      this.facilityRoute.pin(zone, from, label?.centre ?? {
        x: Math.floor((x - frame.offsetX) / frame.scale),
        y: Math.floor((y - frame.offsetY) / frame.scale),
      });
      this.render();
      return;
    }
    const district = this.shownLevelId === CITY_ID && this.sectorLabels.find(hit =>
      Math.abs(x-hit.x) <= hit.width/2 && Math.abs(y-hit.y) <= 16);
    const districtId = district && this.shownLevel()?.layout.districtAt(district.centre);
    const radius = this.lastPointerType === 'mouse' ? MOUSE_HIT_RADIUS : TOUCH_HIT_RADIUS;
    const hit = this.stationHits.find(hit => hit.station.districtId === districtId) ?? this.stationHits
      .map((candidate) => ({ candidate, distance: Math.hypot(candidate.x - x, candidate.y - y) }))
      .filter(({ distance }) => distance <= radius)
      .sort((a, b) => a.distance - b.distance)[0]?.candidate;
    const boarding = this.boardingStation();
    if (!hit || !boarding) return;
    const refusal = tramBoardingRefusal(GAME_CONTENT.tram, { origin: boarding, destinationId: hit.station.id, knowsStation: (id) => this.knows(id) });
    if (!refusal) this.board(hit.station.id);
  }

  private queuePaint(): void {
    if (this.paintQueued || !this.open) return;
    this.paintQueued = true;
    requestAnimationFrame(() => {
      this.paintQueued = false;
      this.paint();
    });
  }

  private paint(): void {
    const level = this.shownLevel();
    const view = this.currentView();
    if (!this.open || !level || !view) return;
    this.clampView(view, level);
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (this.canvas.width !== pixelWidth) this.canvas.width = pixelWidth;
    if (this.canvas.height !== pixelHeight) this.canvas.height = pixelHeight;
    const context = this.canvas.getContext('2d') as CanvasRenderingContext2D;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const frame = this.frameOf(view);
    const objectives = hasStreetPlan(level.id) ? new Set<DistrictId>() : this.objectiveDistrictIds();
    this.paintTiles(context, level, objectives, frame);
    this.paintGrid(context, frame);
    this.paintObjectiveOutlines(context, level, objectives, frame);
    const transit = this.mode === 'transit';
    this.paintPointsOfInterest(context, level, frame, transit);
    if (hasStreetPlan(level.id) && this.world.self && !transit) {
      const scene = guidanceScene(this.world, level);
      const { goals } = guidanceGoals(this.questTracking.target, this.world.self.quests, scene);
      const local = level.id === this.world.zone?.definition.id;
      paintFacilityRoute(context, frame, goals, local ? this.facilityRoute.current(this.world.zone, this.world.selfEntity?.to) : null);
    }
    if (level.id !== CITY_ID) this.paintSettlementLabels(context, level, frame);
    this.stationHits = transit ? this.paintNetwork(context, level, this.boardingStation(), frame) : [];
    if (level.id === CITY_ID) this.paintSettlementLabels(context, level, frame);
    if (!(transit && level.id === CITY_ID)) this.paintSelf(context, level, frame);
  }

  private paintTiles(context: CanvasRenderingContext2D, level: ResolvedLevel, objectives: ReadonlySet<DistrictId>, frame: MapFrame): void {
    const image = this.tileImage(level, objectives);
    const { scene } = level;
    const minX = Math.max(0, Math.floor(-frame.offsetX / frame.scale));
    const minY = Math.max(0, Math.floor(-frame.offsetY / frame.scale));
    const maxX = Math.min(scene.width, Math.ceil((this.canvas.clientWidth - frame.offsetX) / frame.scale));
    const maxY = Math.min(scene.height, Math.ceil((this.canvas.clientHeight - frame.offsetY) / frame.scale));
    if (maxX <= minX || maxY <= minY) return;
    context.imageSmoothingEnabled = false;
    context.drawImage(image, minX, minY, maxX - minX, maxY - minY, frame.offsetX + minX * frame.scale, frame.offsetY + minY * frame.scale, (maxX - minX) * frame.scale, (maxY - minY) * frame.scale);
  }

  private paintGrid(context: CanvasRenderingContext2D, frame: MapFrame): void {
    const step = (frame.scale >= READABLE_SCALE ? 8 : 64) * frame.scale;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    context.fillStyle = 'rgba(130, 190, 255, 0.10)';
    for (let x = frame.offsetX % step; x < width; x += step) context.fillRect(Math.round(x), 0, 1, height);
    for (let y = frame.offsetY % step; y < height; y += step) context.fillRect(0, Math.round(y), width, 1);
  }

  private tileImage(level: ResolvedLevel, objectives: ReadonlySet<DistrictId>): HTMLCanvasElement {
    const key = `${level.id}|${[...objectives].filter((id) => level.districts.some(({ districtId }) => districtId === id)).sort().join(',')}`;
    if (this.tileCache?.key === key) return this.tileCache.image;
    const raster = readySceneRaster(level);
    if (!raster) void sceneRasterFor(level).catch(() => undefined);
    const scene = raster ? { ...rasterLayout(raster), width: level.scene.width, height: level.scene.height } : level.scene;
    const image = h('canvas', {});
    image.width = scene.width;
    image.height = scene.height;
    const context = image.getContext('2d') as CanvasRenderingContext2D;
    const pixels = context.createImageData(scene.width, scene.height);
    const colors = new Map<string, readonly [number, number, number]>();
    for (let y = 0; y < scene.height; y++) {
      for (let x = 0; x < scene.width; x++) {
        const kind = scene.tileAt({ x, y });
        if (kind === 'void') continue;
        const district = level.layout.districtAt({ x, y });
        const target = district !== undefined && objectives.has(district);
        const base = hasStreetPlan(level.id) ? facilityTile(level, { x, y }, kind)
          : target && kind !== 'door' && kind !== 'track'
            ? TILE_KINDS[kind].walkable ? '#65482b' : '#9e7b4d'
            : MAP_TILES[kind];
        const hex = shadeHex(base, heightShade(scene, x, y));
        let rgb = colors.get(hex);
        if (!rgb) {
          const value = Number.parseInt(hex.slice(1), 16);
          rgb = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
          colors.set(hex, rgb);
        }
        const index = (y * scene.width + x) * 4;
        pixels.data[index] = rgb[0];
        pixels.data[index + 1] = rgb[1];
        pixels.data[index + 2] = rgb[2];
        pixels.data[index + 3] = 255;
      }
    }
    context.putImageData(pixels, 0, 0);
    if (hasStreetPlan(level.id)) {
      // Draw machinery in plan view so the suggested detours make sense.
      context.fillStyle = 'rgba(4, 11, 30, 0.54)';
      for (const placement of level.objects) {
        const object = GAME_CONTENT.worldObjects.get(placement.objectId);
        if (!object?.blocksMovement) continue;
        for (const { x, y } of objectFootprintTiles(object, placement)) context.fillRect(x, y, 1, 1);
      }
    }
    this.tileCache = { key, image };
    return image;
  }

  private labelsOf(level: ResolvedLevel): { readonly districts: readonly DistrictLabel[]; readonly regions: readonly RegionLabel[] } {
    const cached = this.levelLabels.get(level.id);
    if (cached) return cached;
    const labels = { districts: districtLabels(level), regions: regionLabels(level, GAME_CONTENT) };
    this.levelLabels.set(level.id, labels);
    return labels;
  }

  private paintSettlementLabels(context: CanvasRenderingContext2D, level: ResolvedLevel, frame: MapFrame): void {
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '700 16px "Rajdhani", sans-serif';
    if (level.id === CITY_ID) {
      this.sectorLabels = [];
      for (const ward of CALDER_WARDS) {
        const tile = level.layout.toLevelPoint(ward.id, ward.entrance);
        const at = level.districts.find(d => d.districtId === ward.id)!.rect;
        const x = frame.offsetX + (at.x + at.width / 2) * frame.scale;
        const y = frame.offsetY + (at.y + at.height * (ward.y ? 0.33 : 0.67)) * frame.scale;
        const small = frame.scale < 1.45;
        const title = ward.name.toUpperCase();
        const subtitle = 'SITE ' + ward.site;
        context.font = '700 ' + (small ? 11 : 14) + 'px Rajdhani, sans-serif';
        const width = context.measureText(title).width + 16;
        context.fillStyle = 'rgba(5, 9, 23, 0.94)';
        context.fillRect(x-width/2, y-16, width, 32);
        context.fillStyle = ward.colour;
        context.fillRect(x-width/2, y-16, 2, 32);
        context.fillText(title, x, y-6);
        context.fillStyle = '#e8f4f8';
        context.font = '600 11px Rajdhani, sans-serif';
        context.fillText(subtitle, x, y+7);
        this.sectorLabels.push({ x, y, width, centre: { x:tile.x+2, y:tile.y+3 } });
      }
      return;
    }
    if (hasStreetPlan(level.id)) {
      // A single district contains the entire site. Identify actual destinations
      // on the floor plan, leaving enough space to see the icons below them.
      this.sectorLabels = [];
      const small = frame.scale < 3.6;
      context.font = '700 ' + (small ? 10 : 12) + 'px "Rajdhani", sans-serif';
      for (const { id, name, rect, safe } of level.areas) {
        const text = id === 'intake' ? 'INTAKE' : name.toUpperCase();
        const x = frame.offsetX + (rect.x + rect.width / 2) * frame.scale;
        const y = frame.offsetY + rect.y * frame.scale + (frame.scale < READABLE_SCALE ? 0 : 2 * frame.scale);
        const w = context.measureText(text).width + 8;
        this.sectorLabels.push({ x, y, width: w, centre: {
          x: rect.x + Math.floor(rect.width / 2), y: rect.y + Math.floor(rect.height / 2),
        } });
        context.fillStyle = 'rgba(5, 9, 23, 0.92)';
        context.fillRect(x-w/2, y-7, w, 14);
        context.fillStyle = safe ? MAP_CYAN : MAP_AMBER;
        context.fillText(text, x, y+1);
      }
      return;
    }
    for (const { regionId, x, y } of this.labelsOf(level).regions) {
      const name = (GAME_CONTENT.regions.get(regionId)?.name ?? regionId).toUpperCase();
      const labelX = frame.offsetX + x * frame.scale;
      const labelY = frame.offsetY + y * frame.scale;
      const labelWidth = context.measureText(name).width + 16;
      context.fillStyle = 'rgba(3, 8, 11, 0.8)';
      context.fillRect(labelX - labelWidth / 2, labelY - 11, labelWidth, 22);
      context.fillStyle = MAP_CYAN;
      context.fillRect(labelX - labelWidth / 2, labelY - 11, 2, 22);
      context.fillText(name, labelX, labelY + 1);
    }
  }

  private paintObjectiveOutlines(context: CanvasRenderingContext2D, level: ResolvedLevel, objectives: ReadonlySet<DistrictId>, frame: MapFrame): void {
    if (objectives.size === 0) return;
    context.strokeStyle = MAP_AMBER;
    context.lineWidth = 2;
    context.setLineDash([5, 4]);
    for (const { districtId, bounds: rect } of this.labelsOf(level).districts) {
      if (!objectives.has(districtId)) continue;
      context.strokeRect(frame.offsetX + rect.x * frame.scale, frame.offsetY + rect.y * frame.scale, rect.width * frame.scale, rect.height * frame.scale);
    }
    context.setLineDash([]);
  }

  private paintPointsOfInterest(context: CanvasRenderingContext2D, level: ResolvedLevel, frame: MapFrame, transit: boolean): void {
    if (transit && level.id === CITY_ID) return;
    const labelled = frame.scale >= ICON_LABEL_SCALE;
    const showResources = frame.scale >= READABLE_SCALE;
    const overview = !showResources && hasStreetPlan(level.id);
    const icons: TilePoint[] = [];
    const alpha = transit ? 0.55 : 1;
    const widthLimit = this.canvas.clientWidth + ICON_SIZE;
    const heightLimit = this.canvas.clientHeight + ICON_SIZE;
    context.save();
    context.font = '600 13px "Rajdhani", sans-serif';
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    const points = this.pointsOn(level);
    const visible = hasStreetPlan(level.id) && this.world.self ? facilityPoints(level, this.world.self.quests, points) : points;
    for (const point of visible) {
      if (transit && point.kind === 'tram') continue;
      if (point.kind === 'gathering' && !showResources) continue;
      if (overview && level.id === CITY_ID && !['tram','passage','quest'].includes(point.kind)) continue;
      if (overview && (point.kind === 'storage' || point.kind === 'crafting')) continue;
      const x = frame.offsetX + (point.position.x + 0.5) * frame.scale;
      const y = frame.offsetY + (point.position.y + 0.5) * frame.scale;
      if (x < -ICON_SIZE && !labelled || x > widthLimit || y < -ICON_SIZE || y > heightLimit) continue;
      const size = overview ? 14 : point.kind === 'gathering' ? RESOURCE_ICON_SIZE : ICON_SIZE;
      if (overview) {
        if (icons.some(icon => Math.hypot(icon.x - x, icon.y - y) < size + 1)) continue;
        icons.push({ x, y });
      }
      drawPoiIcon(context, point.kind, x, y, size, alpha);
      if (!labelled || transit || point.kind === 'gathering') continue;
      const width = context.measureText(point.name).width + 8;
      context.fillStyle = 'rgba(3, 8, 11, 0.75)';
      context.fillRect(x + size / 2 + 3, y - 8, width, 16);
      context.fillStyle = '#e8f4f8';
      context.fillText(point.name, x + size / 2 + 7, y);
    }
    context.restore();
  }

  private paintNetwork(context: CanvasRenderingContext2D, level: ResolvedLevel, boarding: TramStation | undefined, frame: MapFrame): StationHit[] {
    const network = GAME_CONTENT.tram;
    const point = (station: TramStation) => ({
      x: frame.offsetX + (station.platformPoint.x + 0.5) * frame.scale,
      y: frame.offsetY + (station.platformPoint.y + 0.5) * frame.scale,
    });
    for (const line of network.lines.values()) {
      const stations = line.stations.map((id) => network.stations.get(id)).filter((station): station is TramStation => station !== undefined);
      stations.forEach((station, index) => {
        const next = stations[index + 1];
        if (!next) return;
        const here = station.levelId === level.id;
        const there = next.levelId === level.id;
        if (!here && !there) return;
        context.strokeStyle = line.color;
        context.lineWidth = 4;
        context.globalAlpha = this.knows(station.id) && this.knows(next.id) ? 0.9 : 0.35;
        if (here && there) {
          const from = point(station);
          const to = point(next);
          context.beginPath();
          context.moveTo(from.x, from.y);
          context.lineTo(to.x, to.y);
          context.stroke();
        } else {
          const local = here ? station : next;
          const away = here ? next : station;
          if (level.id !== CITY_ID) this.paintLevelLink(context, point(local), away, line.color, level);
        }
        context.globalAlpha = 1;
      });
    }

    const hits: StationHit[] = [];
    const transit = this.mode === 'transit';
    for (const station of network.stations.values()) {
      if (station.levelId !== level.id) continue;
      const { x, y } = point(station);
      const known = this.knows(station.id);
      const lineColor = network.lines.get(station.lineIds[0] ?? '')?.color ?? '#e8f4f8';
      const rideable = transit && boarding !== undefined && known && station.id !== boarding.id;
      if (rideable) {
        context.beginPath();
        context.arc(x, y, 13, 0, Math.PI * 2);
        context.fillStyle = 'rgba(79, 216, 255, 0.18)';
        context.fill();
      }
      context.beginPath();
      context.arc(x, y, station.id === boarding?.id ? 9 : 7, 0, Math.PI * 2);
      context.fillStyle = known ? lineColor : 'rgba(3, 8, 11, 0.9)';
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = known ? '#e8f4f8' : '#6f8794';
      context.stroke();
      if (!known) continue;
      context.font = '600 13px "Rajdhani", sans-serif';
      context.textAlign = 'left';
      if (level.id === CITY_ID) {
        // Districts already carry names. Don't obscure a small map with duplicates.
        if (station.id === boarding?.id) {
          context.fillStyle = '#081321';
          context.fillRect(x-3,y-3,6,6);
        }
        hits.push({ station, x, y });
        continue;
      }
      const labelWidth = context.measureText(station.name).width + 10;
      context.fillStyle = 'rgba(3, 8, 11, 0.75)';
      context.fillRect(x + 11, y - 10, labelWidth, 20);
      context.fillStyle = '#e8f4f8';
      context.fillText(station.name, x + 16, y);
      hits.push({ station, x, y });
    }
    context.textAlign = 'center';
    return hits;
  }

  private paintLevelLink(context: CanvasRenderingContext2D, from: { x: number; y: number }, away: TramStation, color: string, shown: ResolvedLevel): void {
    const awayLevel = GAME_CONTENT.levels.get(away.levelId);
    const depth = awayLevel?.definition.depth ?? 0;
    const goesDown = depth < shown.definition.depth;
    const dy = goesDown ? 28 : -28;
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(from.x, from.y + dy);
    context.stroke();
    context.beginPath();
    context.moveTo(from.x - 5, from.y + dy - Math.sign(dy) * 6);
    context.lineTo(from.x, from.y + dy);
    context.lineTo(from.x + 5, from.y + dy - Math.sign(dy) * 6);
    context.stroke();
    context.font = '600 13px "Rajdhani", sans-serif';
    context.textAlign = 'left';
    context.fillStyle = color;
    context.fillText(`${depth === shown.definition.depth ? 'Express' : goesDown ? 'Down' : 'Up'} to ${awayLevel?.name ?? 'elsewhere'}`, from.x + 8, from.y + dy);
    context.textAlign = 'center';
  }

  private paintSelf(context: CanvasRenderingContext2D, level: ResolvedLevel, frame: MapFrame): void {
    const self = this.world.selfEntity;
    if (!self || this.world.zone?.definition.id !== level.id) return;
    const position: TilePoint = self.to;
    const x = frame.offsetX + (position.x + 0.5) * frame.scale;
    const y = frame.offsetY + (position.y + 0.5) * frame.scale;
    context.beginPath();
    context.arc(x, y, 6, 0, Math.PI * 2);
    context.fillStyle = MAP_CYAN;
    context.shadowColor = MAP_CYAN;
    context.shadowBlur = 12;
    context.fill();
    context.shadowBlur = 0;
    context.font = '700 13px "Rajdhani", sans-serif';
    const labelY = y < 28 ? y + 16 : y - 16;
    context.fillStyle = '#071022';
    context.fillRect(x-15, labelY-8, 30, 16);
    context.fillStyle = MAP_CYAN;
    context.fillText('YOU', x, labelY);
  }
}

function levelName(levelId: LevelId): string {
  return GAME_CONTENT.levels.get(levelId)?.name ?? levelId;
}
