import { portraitPanelLimit, uiScaleCeiling } from '../hud/fitLayout.ts';
import {
  CLINIC,
  LONG_BLINK,
  GAME_CONTENT,
  salvageSourceOf,
  npcQuestMarker,
  objectiveAreas,
  objectiveCreatureIds,
  objectiveObjectIds,
  relativeThreat,
  type ItemId,
  type NpcQuestMarker,
  type TilePoint,
  whisperPrefix,
} from '@containment/shared';
import type { AppNavigator } from '../app.ts';
import type { DevTools } from '../dev/devTools.ts';
import { ChatLog } from '../hud/chatLog.ts';
import { CombatOverlay } from '../hud/combatOverlay.ts';
import { ContextMenu } from '../hud/contextMenu.ts';
import { DialogueBox } from '../hud/dialogueBox.ts';
import { InteractionBubble, bubbleMeta, type BubbleContent } from '../hud/interactionBubble.ts';
import { Minimap } from '../hud/minimap.ts';
import { ClickIndicator, type ClickTone } from '../hud/clickIndicator.ts';
import { ContractBoardWindow } from '../hud/contractBoardWindow.ts';
import { ObjectiveTracker } from '../hud/objectiveTracker.ts';
import { MarketWindow } from '../hud/marketWindow.ts';
import { InventoryModeSlot } from '../hud/inventoryMode.ts';
import { ShopWindow } from '../hud/shopWindow.ts';
import { ActivityBar } from '../hud/activityBar.ts';
import { CraftingWindow } from '../hud/craftingWindow.ts';
import { QuestInfoWindow } from '../hud/questInfoWindow.ts';
import { ItemSourcesWindow } from '../hud/itemSourcesWindow.ts';
import { SkillGuideWindow } from '../hud/skillGuideWindow.ts';
import { StorageWindow } from '../hud/storageWindow.ts';
import { TramRide } from '../hud/tramRide.ts';
import { WorldMap } from '../hud/worldMap.ts';
import { SettingsWindow } from '../hud/settingsWindow.ts';
import { frameIntervalFor, gameSettings } from '../state/gameSettings.ts';
import { setTooltipEquipment } from '../ui/itemTooltip.ts';
import { PartyFrame } from '../hud/partyFrame.ts';
import { SidePanel } from '../hud/sidePanel.ts';
import { SpeechLayer } from '../hud/speechLayer.ts';
import { VitalsPanel } from '../hud/vitalsPanel.ts';
import { BoostBar } from '../hud/boostBar.ts';
import { createBestiaryTab } from '../hud/tabs/bestiaryTab.ts';
import { createContractsTab } from '../hud/tabs/contractsTab.ts';
import { createSocialTab } from '../hud/tabs/socialTab.ts';
import { createDossierTab } from '../hud/tabs/dossierTab.ts';
import { createEquipmentTab } from '../hud/tabs/equipmentTab.ts';
import { createInventoryTab } from '../hud/tabs/inventoryTab.ts';
import { createQuestsTab } from '../hud/tabs/questsTab.ts';
import { GuidanceRoute } from '../state/guidanceRoute.ts';
import { GuidanceTracking } from '../state/guidanceTracking.ts';
import { SocialState } from '../state/socialState.ts';
import { createSkillsTab } from '../hud/tabs/skillsTab.ts';
import { actionsForTarget, type ActionContext } from '../input/worldActions.ts';
import { GameRenderer } from '../render/gameRenderer.ts';
import type { ClickMarker, PickTarget } from '../render/pickTarget.ts';
import { h, isTextEntry, replaceChildren, type Screen } from '../ui/dom.ts';
import { placeName } from '../ui/placeName.ts';
import { COMPACT_LANDSCAPE_QUERY, isCoarsePointer, isCompactLayout } from '../ui/viewport.ts';

const FRAME_CAP_SLACK_MS = 2;
const FPS_SAMPLE_MS = 500;
const TOUCH_DRAG_THRESHOLD_PIXELS = 10;
const LOADING_MIN_VISIBLE_MS = 450;
const CAMERA_HINT_MS = 12_000;
const ORBIT_YAW_PER_PIXEL = 0.008;
const ORBIT_PITCH_PER_PIXEL = 0.006;
const ZOOM_STEP = 1.12;
const HUD_COLUMN_GAP = 8;
const CRAMPED_OBJECTIVES_PX = 44;
const PLAYER_CLEARANCE_PX = 60;
const TOP_WINDOWS = ['.shop-window', '.storage-window', '.market-window', '.contract-window', '.quest-info-window', '.skill-guide-window', '.item-sources-window'];
const DESKTOP_TOP_WINDOWS = ['.shop-window', '.storage-window', '.crafting-window', '.market-window', '.contract-window', '.settings-window', '.skill-guide-window', '.item-sources-window'];
const PLAYER_HEAD_ROOM_PX = 75;
const AVATAR_BAND_PX = 200;
const PLAYER_FEET_ROOM_PX = 125;
const COMPACT_PORTRAIT_QUERY = '(max-width: 760px) and (min-height: 521px)';

const isSalvageNode = (id: string): boolean => {
  const definition = GAME_CONTENT.worldObjects.get(id);
  return definition !== undefined && salvageSourceOf(definition) !== undefined;
};

interface PinchState {
  readonly distance: number;
  readonly midX: number;
  readonly midY: number;
}

interface DragState {
  readonly button: number;
  readonly touch: boolean;
  readonly startX: number;
  readonly startY: number;
  lastX: number;
  lastY: number;
  rotating: boolean;
}

export function createGameScreen(app: AppNavigator): Screen {
  const { connection, world } = app;
  const canvas = h('canvas', { className: 'world-canvas' });
  const renderer = new GameRenderer(canvas, world);
  const menu = new ContextMenu();
  const social = new SocialState(connection);
  const chat = new ChatLog(connection, social);
  const whisper = (name: string) => chat.focusInput(whisperPrefix(name));
  const party = new PartyFrame(connection, social, menu, whisper);
  const dialogue = new DialogueBox(connection);
  const guidanceTracking = new GuidanceTracking(isSalvageNode);
  const objectives = new ObjectiveTracker(guidanceTracking);
  const guidanceRoute = new GuidanceRoute(world);
  guidanceTracking.onChange(() => refreshGuidance());
  const bubble = new InteractionBubble();
  const speech = new SpeechLayer();
  const combatOverlay = new CombatOverlay(world);
  const boosts = new BoostBar();
  const vitals = new VitalsPanel();
  const inventoryModes = new InventoryModeSlot();
  const shop = new ShopWindow(connection, world, menu, inventoryModes);
  const storage = new StorageWindow(connection, world, menu, inventoryModes);
  const skillGuideWindow = new SkillGuideWindow(world, guidanceTracking);
  const questInfo = new QuestInfoWindow(guidanceTracking);
  const market = new MarketWindow(connection, world);
  const contractBoard = new ContractBoardWindow(connection, world);
  const itemSourcesWindow = new ItemSourcesWindow();
  const crafting = new CraftingWindow(connection, world, (itemId) => itemSourcesWindow.show(itemId));
  const activity = new ActivityBar(connection, world);
  const clickIndicator = new ClickIndicator();
  const zoneBanner = h('div', { className: 'zone-banner' });
  const loadingMarker = h('div', { className: 'loading-marker', role: 'status' }, h('span', { className: 'loading-marker-spinner' }), 'Loading');
  let loadingVisibleUntil = 0;
  const cameraHint = h('div', { className: 'camera-hint' },
    isCoarsePointer() ? 'Drag to rotate · Pinch to zoom · Hold for options' : 'Middle-drag or Q / E to rotate · Scroll to zoom · Home to reset');
  let cameraHintTimer: number | undefined;
  const destination = h('h2');
  const deployment = h('div', { className: 'deployment', role: 'status' },
    h('img', { src: '/favicon.svg', alt: '', width: 56, height: 42 }),
    h('p', { className: 'eyebrow' }, 'MCorp · Deploying'),
    destination,
    h('div', { className: 'deployment-signal' }),
  );

  let hover: PickTarget | null = null;
  let clickMarker: ClickMarker | null = null;
  let npcMarkers = new Map<string, NpcQuestMarker>();
  let objectiveObjects = new Set<string>();
  let objectiveCreatures = new Set<string>();
  let objectiveBeacons: TilePoint[] = [];
  let pointer: { x: number; y: number; clientX: number; clientY: number } | null = null;
  let drag: DragState | null = null;
  let pointerIsTouch = false;
  const touches = new Map<number, { x: number; y: number }>();
  let pinch: PinchState | null = null;
  let multiTouchGesture = false;
  let frameHandle = 0;
  let frameInterval = 0;
  let lastDrawn = -Infinity;
  let fpsFrames = 0;
  let fpsSince = performance.now();
  const fpsCounter = h('div', { className: 'fps-counter', hidden: true, ariaHidden: 'true' });
  let clickOrigin: { clientX: number; clientY: number } | null = null;

  const examine = (text: string) => chat.push({ channel: 'examine', text });
  const itemExaminer = { examine, sources: (itemId: ItemId) => itemSourcesWindow.show(itemId) };
  const actionContext = (): ActionContext => ({
    connection,
    selfEntityId: world.selfEntityId,
    examine,
    markClick: (tile, tone) => markDestination(tile, tone),
    whisper,
  });

  const markDestination = (tile: TilePoint, tone: ClickTone) => {
    clickMarker = { tile, tone, startedAt: performance.now() };
    minimap.setDestination(tile, tone);
    if (clickOrigin) clickIndicator.show(clickOrigin.clientX, clickOrigin.clientY, tone);
  };

  const walkTo = (tile: TilePoint, clientX: number, clientY: number) => {
    const target = world.walkTargetFor(tile);
    if (!target) return;
    clickOrigin = { clientX, clientY };
    markDestination(target, 'walk');
    connection.send({ type: 'world.walk', target });
  };

  const worldMap = new WorldMap(connection, world, guidanceTracking);
  const tramRide = new TramRide(connection, world);
  const settings = new SettingsWindow(gameSettings, {
    leaveWorld: () => connection.send({ type: 'character.leaveWorld' }),
    signOut: () => connection.send({ type: 'auth.logout' }),
  });
  const minimap = new Minimap(world, walkTo, () => worldMap.toggle(), () => settings.toggle());
  const topRight = h('div', { className: 'hud-top-right' }, minimap.element, objectives.element);
  const sidePanel = new SidePanel([
    createInventoryTab(connection, menu, itemExaminer, inventoryModes),
    createEquipmentTab(connection, world, menu, itemExaminer),
    createSkillsTab((skill) => skillGuideWindow.show(skill)),
    createQuestsTab(menu, guidanceTracking, questInfo),
    createContractsTab(),
    createSocialTab(connection, social, { whisper }),
    createBestiaryTab(),
    createDossierTab(connection, world),
  ]);
  const stopInventoryModes = inventoryModes.onChange((mode) => {
    if (mode) sidePanel.select('inventory');
  });

  const refreshBeacons = () => {
    const self = world.self;
    const areas = world.zone?.definition.areas ?? [];
    if (!self) return;
    const preferred = guidanceTracking.questPreference();
    if (preferred === false) {
      objectiveBeacons = [];
      return;
    }
    objectiveBeacons = objectiveAreas(self.quests, GAME_CONTENT.quests, preferred).flatMap((target) =>
      areas
        .filter((area) => area.districtId === target.districtId && area.id === target.areaId)
        .map((area) => ({ x: area.rect.x + Math.floor(area.rect.width / 2), y: area.rect.y + Math.floor(area.rect.height / 2) })),
    );
  };

  const refreshGuidance = () => {
    const self = world.self;
    if (!self) return;
    const inClinic = world.zone?.definition.id === CLINIC;
    const localCase = self.quests[LONG_BLINK];
    const suggest = localCase?.status === 'active' && (inClinic || localCase.stepId === 'home' || localCase.stepId === 'check-in');
    guidanceTracking.bind(self.characterId, suggest ? LONG_BLINK : undefined);
    const preferred = guidanceTracking.questPreference();
    const resourceId = guidanceTracking.resourceId;
    npcMarkers = new Map();
    for (const npc of GAME_CONTENT.npcs.values()) {
      const marker = npcQuestMarker(npc.id, self.quests, GAME_CONTENT.quests, preferred || null);
      if (marker && (preferred !== false || marker === 'available')) npcMarkers.set(npc.id, marker);
    }
    setTooltipEquipment(self.equipment);
    party.update(self.characterId);
    objectiveObjects = resourceId ? new Set([resourceId]) : objectiveObjectIds(self.quests, GAME_CONTENT.quests, preferred || null, GAME_CONTENT.worldObjects, GAME_CONTENT.recipes, self.relay);
    objectiveCreatures = resourceId ? new Set() : objectiveCreatureIds(self.quests, GAME_CONTENT.quests, preferred || null, new Set(self.studiedCreatures));
    refreshBeacons();
    guidanceRoute.invalidate();
    objectives.update(self);
    sidePanel.update(self);
  };

  const showZoneBanner = () => {
    const district = world.currentDistrict();
    if (!district) return;
    const layerLabel = world.layer > 1 ? ` · Layer ${world.layer}` : '';
    const sector = world.currentSector();
    const place = placeName(sector?.name ?? district.name);
    const label = sector ? (place.building ?? district.name) + (sector.safe ? ' · Secure' : ' · Live threats') : district.subtitle;
    replaceChildren(zoneBanner, h('p', { className: 'zone-subtitle' }, label + layerLabel), h('h2', { className: 'zone-name' }, place.name));
    zoneBanner.classList.remove('visible');
    void zoneBanner.offsetWidth;
    zoneBanner.classList.add('visible');
  };

  let shownDistrictId: string | null = null;

  const onZoneChanged = () => {
    destination.textContent = world.currentDistrict()?.name ?? 'New Meridian';
    deployment.classList.remove('ready');
    renderer.rebuildZone();
    guidanceRoute.invalidate();
    minimap.rebuild();
    refreshGuidance();
    shownDistrictId = null;
  };

  const followDistrict = () => {
    const district = world.currentDistrict();
    if (!district) return;
    const key = district.id + '/' + (world.currentSector()?.id ?? '');
    if (key === shownDistrictId) return;
    shownDistrictId = key;
    minimap.refreshTitle();
    showZoneBanner();
  };

  const bubbleContentFor = (target: PickTarget | null): BubbleContent | null => {
    if (!target || target.kind === 'tile') return null;
    const actions = actionsForTarget(target, actionContext());
    if (target.kind === 'groundItem') {
      return { actions, subtitle: target.item.owned ? 'Reserved for you' : 'Unclaimed' };
    }
    if (target.kind === 'object') {
      return { actions, objective: objectiveObjects.has(target.definition.id) };
    }
    const { entity } = target;
    if (entity.id === world.selfEntityId) return null;
    if (entity.kind === 'creature') {
      const creature = entity.creatureId ? GAME_CONTENT.creatures.get(entity.creatureId) : undefined;
      return {
        actions,
        subtitle: creature ? [`Level ${creature.level}`, creature.designation].filter(Boolean).join(' · ') : undefined,
        threat: creature && world.self ? relativeThreat(world.self.combatLevel, creature.level) : undefined,
        objective: Boolean(entity.creatureId && objectiveCreatures.has(entity.creatureId)),
      };
    }
    const marker = entity.npcId ? npcMarkers.get(entity.npcId) : undefined;
    return {
      actions,
      subtitle: entity.kind === 'npc' ? entity.title : 'Operative',
      objective: marker === 'objective',
    };
  };

  const refreshHover = () => {
    if (!pointer || menu.isOpen || drag?.rotating) {
      bubble.hide();
      return;
    }
    hover = renderer.pick(pointer.x, pointer.y);
    const content = pointerIsTouch ? null : bubbleContentFor(hover);
    if (content) bubble.show(pointer.clientX, pointer.clientY, content);
    else bubble.hide();
    canvas.style.cursor = hover && hover.kind !== 'tile' ? 'pointer' : drag?.rotating ? 'grabbing' : 'default';
  };

  let devTools: DevTools | null = null;
  let unmounted = false;

  const placeUnderPointer = (tools: DevTools) => {
    const ground = pointer && renderer.pickAll(pointer.x, pointer.y).find((target) => target.kind === 'tile');
    if (ground) tools.placeAt(ground.tile);
  };

  const performPrimaryAction = () => {
    if (devTools?.armed) {
      placeUnderPointer(devTools);
      return;
    }
    refreshHover();
    clickOrigin = pointer ? { clientX: pointer.clientX, clientY: pointer.clientY } : null;
    actionsForTarget(hover, actionContext())[0]?.run();
  };

  const trackPointer = (event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top, clientX: event.clientX, clientY: event.clientY };
  };

  const measurePinch = (): PinchState | null => {
    const [first, second] = [...touches.values()];
    if (!first || !second) return null;
    return { distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)), midX: (first.x + second.x) / 2, midY: (first.y + second.y) / 2 };
  };

  const forgetTouchPointer = () => {
    pointer = null;
    hover = null;
  };

  canvas.addEventListener('pointerdown', (event) => {
    pointerIsTouch = event.pointerType === 'touch';
    if (pointerIsTouch) {
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      if (touches.size >= 2) {
        drag = null;
        multiTouchGesture = true;
        pinch = measurePinch();
        bubble.hide();
        cameraHint.classList.add('dismissed');
        return;
      }
      multiTouchGesture = false;
      trackPointer(event);
    }
    if (event.button !== 0 && event.button !== 1) return;
    if (event.button === 1) event.preventDefault();
    drag = { button: event.button, touch: pointerIsTouch, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, rotating: event.button === 1 };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') {
      if (!touches.has(event.pointerId)) return;
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pinch) {
        const next = measurePinch();
        if (next) {
          renderer.cameraRig.zoom(pinch.distance / next.distance);
          renderer.cameraRig.orbit(-(next.midX - pinch.midX) * ORBIT_YAW_PER_PIXEL, (next.midY - pinch.midY) * ORBIT_PITCH_PER_PIXEL);
          pinch = next;
        }
        return;
      }
    } else {
      pointerIsTouch = false;
      trackPointer(event);
    }
    if (drag) {
      const travelled = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (!drag.rotating && drag.touch && travelled > TOUCH_DRAG_THRESHOLD_PIXELS) {
        drag.rotating = true;
        cameraHint.classList.add('dismissed');
      }
      if (drag.rotating) {
        renderer.cameraRig.orbit(-(event.clientX - drag.lastX) * ORBIT_YAW_PER_PIXEL, (event.clientY - drag.lastY) * ORBIT_PITCH_PER_PIXEL);
        bubble.hide();
      }
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
    }
  });

  const endTouch = (event: PointerEvent): boolean => {
    if (event.pointerType !== 'touch') return false;
    touches.delete(event.pointerId);
    if (touches.size < 2) pinch = null;
    if (!multiTouchGesture) return false;
    drag = null;
    if (touches.size === 0) {
      multiTouchGesture = false;
      forgetTouchPointer();
    }
    return true;
  };

  canvas.addEventListener('pointerup', (event) => {
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (endTouch(event)) return;
    const finished = drag;
    drag = null;
    if (finished && finished.button === 0 && !finished.rotating && !menu.isOpen) performPrimaryAction();
    if (finished?.touch && !menu.isOpen) forgetTouchPointer();
  });

  canvas.addEventListener('pointercancel', (event) => {
    endTouch(event);
    drag = null;
    if (event.pointerType === 'touch' && touches.size === 0) forgetTouchPointer();
  });

  canvas.addEventListener('pointerleave', () => {
    if (drag || pointerIsTouch) return;
    pointer = null;
    hover = null;
    bubble.hide();
  });

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    refreshHover();
    const targets = pointer ? renderer.pickAll(pointer.x, pointer.y) : hover ? [hover] : [];
    const context = actionContext();
    const stacked = targets.flatMap((target) => actionsForTarget(target, context));
    const walk = stacked.findLast((action) => action.verb === 'Walk here');
    const actions = [...stacked.filter((action) => action.verb !== 'Walk here'), ...(devTools?.actionsFor(targets) ?? []), ...(walk ? [walk] : [])];
    const touchContent = pointerIsTouch ? bubbleContentFor(targets.find((target) => target.kind !== 'tile') ?? null) : null;
    const touchDetails = touchContent ? bubbleMeta(touchContent) : null;
    bubble.hide();
    drag = null;
    if (pointerIsTouch) forgetTouchPointer();
    clickOrigin = { clientX: event.clientX, clientY: event.clientY };
    if (actions.length > 0) menu.open(event.clientX, event.clientY, actions, touchDetails);
  });

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    renderer.cameraRig.zoom(event.deltaY > 0 ? ZOOM_STEP : 1 / ZOOM_STEP);
    cameraHint.classList.add('dismissed');
  }, { passive: false });

  const onKeyDown = (event: KeyboardEvent) => {
    if (chat.isTyping()) return;
    if (isTextEntry(event.target)) {
      if (event.key === 'Escape' && event.target instanceof HTMLElement) event.target.blur();
      return;
    }
    const activatesFocused = (event.key === 'Enter' || event.key === ' ')
      && event.target instanceof Element
      && event.target.closest('button, [role="button"], input, textarea, select') !== null;
    if (activatesFocused) return;
    if (devTools?.handleKey(event)) {
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape' && itemSourcesWindow.isOpen) {
      itemSourcesWindow.hide();
      return;
    }
    if (event.key === 'Escape' && shop.isOpen) {
      shop.requestClose();
      return;
    }
    if (event.key === 'Escape' && crafting.isOpen) {
      crafting.requestClose();
      return;
    }
    if (event.key === 'Escape' && questInfo.isOpen) {
      questInfo.hide();
      return;
    }
    if (event.key === 'Escape' && skillGuideWindow.isOpen) {
      skillGuideWindow.hide();
      return;
    }
    if (event.key === 'Escape' && storage.isOpen) {
      storage.requestClose();
      return;
    }
    if (event.key === 'Escape' && market.isOpen) {
      market.requestClose();
      return;
    }
    if (event.key === 'Escape' && contractBoard.isOpen) {
      contractBoard.requestClose();
      return;
    }
    if (event.key === 'Escape' && settings.isOpen) {
      settings.requestClose();
      return;
    }
    if (event.key === 'Escape' && worldMap.isOpen) {
      worldMap.requestClose();
      return;
    }
    if ((event.key === 'm' || event.key === 'M') && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      worldMap.toggle();
      return;
    }
    if ((event.key === 'h' || event.key === 'H') && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      const hd = !gameSettings.current.hd;
      gameSettings.update({ hd });
      chat.push({ channel: 'notice', text: hd ? 'HD mode on.' : 'HD mode off.' });
      return;
    }
    if (dialogue.handleKey(event.key)) {
      event.preventDefault();
      return;
    }
    if (event.key === 'Escape' && !menu.isOpen && !sidePanel.isCollapsed) {
      sidePanel.collapse();
      return;
    }
    if (renderer.cameraRig.pressKey(event.key, true)) {
      event.preventDefault();
      cameraHint.classList.add('dismissed');
      return;
    }
    if (event.key === 'Home') {
      renderer.cameraRig.reset();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      chat.focusInput();
      return;
    }
    const panelKey = event.ctrlKey || event.altKey || event.metaKey ? null : /^F?([1-8])$/.exec(event.key);
    if (panelKey) {
      event.preventDefault();
      sidePanel.toggleByIndex(Number(panelKey[1]) - 1);
    }
  };
  const onKeyUp = (event: KeyboardEvent) => {
    renderer.cameraRig.pressKey(event.key, false);
  };
  const onBlur = () => renderer.cameraRig.releaseAllKeys();
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  const onResize = () => {
    renderer.resize();
    applyUiScale();
    fitHudColumns();
  };
  window.addEventListener('resize', onResize);

  const unsubscribers = [world.on('zoneChanged', onZoneChanged), world.on('selfChanged', refreshGuidance)];

  const loop = (now: number) => {
    frameHandle = requestAnimationFrame(loop);
    if (frameInterval > 0 && now - lastDrawn < frameInterval - FRAME_CAP_SLACK_MS) return;
    lastDrawn = frameInterval > 0 && now - lastDrawn < frameInterval * 2 ? Math.min(now, lastDrawn + frameInterval) : now;
    fpsFrames++;
    if (now - fpsSince >= FPS_SAMPLE_MS) {
      if (!fpsCounter.hidden) fpsCounter.textContent = `${Math.round((fpsFrames * 1000) / (now - fpsSince))} fps`;
      fpsFrames = 0;
      fpsSince = now;
    }
    const waypoint = worldMap.facilityRoute.current(world.zone, world.selfEntity?.to);
    renderer.render(now, {
      hover, clickMarker, objectiveObjectIds: objectiveObjects, npcMarkers, objectiveCreatureIds: objectiveCreatures,
      objectiveBeacons, pinned: waypoint !== null,
      guidanceRoute: waypoint ?? guidanceRoute.current(now, guidanceTracking.target),
    });
    if (renderer.deploying) return;
    if (!deployment.classList.contains('ready')) {
      deployment.classList.add('ready');
      if (cameraHintTimer === undefined) cameraHintTimer = window.setTimeout(() => cameraHint.classList.add('dismissed'), CAMERA_HINT_MS);
    }
    objectives.setRoute(guidanceRoute.via, guidanceRoute.exhausted, guidanceRoute.unreachable);
    if (renderer.loading) loadingVisibleUntil = now + LOADING_MIN_VISIBLE_MS;
    loadingMarker.classList.toggle('visible', now < loadingVisibleUntil);
    refreshHover();
    speech.update(world, renderer, now);
    combatOverlay.update(world, renderer, now, hover);
    vitals.update(world);
    boosts.update(world, now);
    minimap.render(now, renderer.cameraRig.headingRadians);
    followDistrict();
  };

  const chatAbove = h('div', { className: 'hud-chat-above' }, boosts.element, chat.toasts);
  chat.element.append(chatAbove);
  const topLeft = h('div', { className: 'hud-top-left' }, vitals.element, party.element);
  const element = h(
    'div',
    { className: 'screen game-screen' },
    canvas,
    speech.element,
    combatOverlay.element,
    h('div', { className: 'scanlines' }),
    fpsCounter,
    zoneBanner,
    cameraHint,
    topLeft,
    topRight,
    loadingMarker,
    sidePanel.element,
    chat.element,
    dialogue.element,
    shop.element,
    crafting.element,
    storage.element,
    skillGuideWindow.element,
    itemSourcesWindow.element,
    questInfo.element,
    market.element,
    contractBoard.element,
    worldMap.element,
    settings.element,
    activity.element,
    tramRide.element,
    clickIndicator.element,
    bubble.element,
    menu.element,
    deployment,
  );

  let requestedUiScale = 1;
  const applyUiScale = () => {
    const ceiling = uiScaleCeiling({ width: window.innerWidth, height: window.innerHeight }, isCompactLayout());
    document.documentElement.style.setProperty('--ui-scale', String(Math.min(requestedUiScale, ceiling)));
    settings.setScaleCeiling(ceiling);
  };

  const compactLandscape = window.matchMedia(COMPACT_LANDSCAPE_QUERY);
  const compactPortrait = window.matchMedia(COMPACT_PORTRAIT_QUERY);
  let chatYieldedToPanel = false;
  sidePanel.onChange((open) => {
    if (!compactPortrait.matches) return;
    if (open && !chat.isCollapsed()) {
      chatYieldedToPanel = true;
      chat.setCollapsed(true);
    } else if (!open && chatYieldedToPanel) {
      chatYieldedToPanel = false;
      chat.setCollapsed(false);
    }
  });
  chat.onExpand(() => {
    chatYieldedToPanel = false;
    if (compactPortrait.matches && !sidePanel.isCollapsed) sidePanel.collapse();
  });
  const visibleTop = (candidates: readonly Element[]) => Math.min(...candidates
    .filter((candidate) => getComputedStyle(candidate).visibility !== 'hidden')
    .map((candidate) => candidate.getBoundingClientRect())
    .filter((rect) => rect.height > 0)
    .map((rect) => rect.top));
  const placeCompactHud = () => {
    const compact = isCompactLayout();
    // Use the space beside the minimap before covering the character or the
    // next quest target. Fall back to stacking when large text leaves no room.
    const besideMap = compactPortrait.matches && sidePanel.isCollapsed && topLeft.clientWidth >= 148;
    const objectivesHome = !compact || besideMap || (compactLandscape.matches && !sidePanel.isCollapsed) ? topLeft : topRight;
    if (objectives.element.parentElement !== objectivesHome) objectivesHome.append(objectives.element);
    if (activity.element.parentElement !== chatAbove) chatAbove.insertBefore(activity.element, chat.toasts);
    if (compact) {
      if (chatAbove.lastElementChild !== vitals.element) chatAbove.append(vitals.element);
    } else if (topLeft.firstElementChild !== vitals.element) {
      topLeft.prepend(vitals.element);
    }
  };
  const markClippedObjectives = () => {
    const list = objectives.element.querySelector('.objectives-list');
    objectives.element.classList.toggle('clipped', list !== null && list.scrollHeight - list.scrollTop > list.clientHeight + 1);
  };
  objectives.element.addEventListener('scroll', markClippedObjectives, { capture: true, passive: true });
  const limitObjectives = (floor: number, yielding: boolean) => {
    const scale = parseFloat(getComputedStyle(topLeft).zoom) || 1;
    const toggle = objectives.element.querySelector('.objectives-toggle');
    const listTop = objectives.element.getBoundingClientRect().top + (toggle?.getBoundingClientRect().height ?? 0);
    const room = Number.isFinite(floor) ? (floor - listTop - HUD_COLUMN_GAP) / scale : window.innerHeight;
    objectives.element.style.setProperty('--objectives-room', `${Math.max(0, Math.floor(room))}px`);
    objectives.element.classList.toggle('cramped', yielding || (!compactLandscape.matches && room < CRAMPED_OBJECTIVES_PX));
    markClippedObjectives();
  };
  let panelYieldedToDialogue: string | null = null;
  const yieldPanelToDialogue = () => {
    const open = !dialogue.element.hidden;
    if (open && isCompactLayout() && !sidePanel.isCollapsed && panelYieldedToDialogue === null) {
      panelYieldedToDialogue = sidePanel.activeId;
      sidePanel.collapse();
    } else if (!open && panelYieldedToDialogue !== null) {
      const restore = panelYieldedToDialogue;
      panelYieldedToDialogue = null;
      if (sidePanel.isCollapsed) sidePanel.select(restore);
    }
  };
  const fitHudColumns = () => {
    yieldPanelToDialogue();
    placeCompactHud();
    const chatTop = visibleTop([chat.element, ...chatAbove.children]);
    if (Number.isFinite(chatTop)) element.style.setProperty('--hud-chat-top', `${Math.round(chatTop)}px`);
    if (!isCompactLayout()) {
      topLeft.style.removeProperty('max-height');
      const besideChat = topLeft.getBoundingClientRect().right <= chat.element.getBoundingClientRect().left;
      limitObjectives(besideChat ? window.innerHeight : chatTop, false);
      frameCamera(null);
      return;
    }
    const scale = parseFloat(getComputedStyle(topLeft).zoom) || 1;
    const columnTop = visibleTop([chat.element, ...chatAbove.children, dialogue.element, ...(compactLandscape.matches ? [] : [sidePanel.element])]);
    const leftRoom = (columnTop - topLeft.getBoundingClientRect().top - HUD_COLUMN_GAP) / scale;
    topLeft.style.maxHeight = `${Math.max(0, Math.floor(leftRoom))}px`;
    topLeft.classList.toggle('overflowing', topLeft.scrollHeight > topLeft.clientHeight + 1);
    const portraitPanelOpen = !compactLandscape.matches && !sidePanel.isCollapsed;
    limitObjectives(compactLandscape.matches ? sidePanel.element.getBoundingClientRect().top : columnTop, portraitPanelOpen);
    topLeft.classList.toggle('panel-open', portraitPanelOpen);
    if (!compactLandscape.matches) {
      const panelRect = sidePanel.element.getBoundingClientRect();
      const stackTop = visibleTop([chat.element, ...chatAbove.children]);
      const stackHeight = Number.isFinite(stackTop) ? panelRect.top - stackTop : 0;
      const available = panelRect.bottom - topRight.getBoundingClientRect().bottom - stackHeight - HUD_COLUMN_GAP;
      const limit = `${portraitPanelLimit(available, scale, AVATAR_BAND_PX)}px`;
      if (element.style.getPropertyValue('--portrait-panel-max') !== limit) {
        element.style.setProperty('--portrait-panel-max', limit);
        sidePanel.refit();
      }
    } else {
      element.style.removeProperty('--portrait-panel-max');
    }
    frameCamera(portraitPanelOpen ? columnTop : null);
  };
  const visibleRect = (candidate: HTMLElement): DOMRect | null => {
    if (candidate.hidden || candidate.offsetParent === null) return null;
    const rect = candidate.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 ? rect : null;
  };
  const frameCamera = (portraitColumnTop: number | null) => {
    const centreX = window.innerWidth / 2;
    const centreY = window.innerHeight / 2;
    const dialogueRect = visibleRect(dialogue.element);
    const leftDock = compactLandscape.matches
      ? [dialogue.element, questInfo.element, skillGuideWindow.element, itemSourcesWindow.element].map(visibleRect).find((rect) => rect !== null)
      : null;
    if (leftDock) {
      const targetX = (leftDock.right + window.innerWidth) / 2;
      renderer.cameraRig.shiftView(Math.min(0, centreX - targetX), 0);
      return;
    }
    const shown = (names: readonly string[]) => names.flatMap((name) => {
      const candidate = document.querySelector<HTMLElement>(name);
      const rect = candidate ? visibleRect(candidate) : null;
      return rect && getComputedStyle(candidate as HTMLElement).visibility !== 'hidden' ? [rect] : [];
    });
    if (portraitColumnTop !== null) {
      const covers = [...topRight.children, ...topLeft.children].flatMap((candidate) => {
        const rect = candidate instanceof HTMLElement ? visibleRect(candidate) : null;
        return rect && getComputedStyle(candidate).visibility !== 'hidden' ? [rect] : [];
      });
      const freeTop = Math.max(0, ...[...covers, ...shown(TOP_WINDOWS)].map((rect) => rect.bottom));
      const middle = portraitColumnTop > freeTop ? (freeTop + portraitColumnTop) / 2 : portraitColumnTop / 2;
      const roomy = portraitColumnTop - freeTop >= AVATAR_BAND_PX;
      const target = roomy ? Math.min(Math.max(middle, freeTop + PLAYER_HEAD_ROOM_PX), portraitColumnTop - PLAYER_FEET_ROOM_PX) : middle;
      renderer.cameraRig.shiftView(0, centreY - target);
      return;
    }
    if (dialogueRect && dialogueRect.top < centreY + PLAYER_CLEARANCE_PX) {
      renderer.cameraRig.shiftView(0, Math.max(0, centreY - dialogueRect.top / 2));
      return;
    }
    if (!isCompactLayout()) {
      const quest = visibleRect(questInfo.element);
      if (quest && quest.left < centreX + PLAYER_CLEARANCE_PX) {
        renderer.cameraRig.shiftView(Math.max(0, centreX - quest.left / 2), 0);
        return;
      }
      const top = shown(DESKTOP_TOP_WINDOWS).find((rect) => rect.bottom > centreY - PLAYER_CLEARANCE_PX && rect.left < centreX && rect.right > centreX);
      if (top) {
        const target = (top.bottom + window.innerHeight) / 2;
        renderer.cameraRig.shiftView(0, Math.min(0, centreY - target));
        return;
      }
    }
    renderer.cameraRig.shiftView(0, 0);
  };
  compactLandscape.addEventListener('change', fitHudColumns);

  const stopSettings = gameSettings.subscribe((next) => {
    renderer.applyGraphics(next);
    requestedUiScale = next.uiScale;
    applyUiScale();
    element.classList.toggle('no-scanlines', !next.scanlines);
    frameInterval = frameIntervalFor(next.frameCap);
    fpsCounter.hidden = !next.fpsCounter;
    sidePanel.refit();
  });

  const panelObserver = new ResizeObserver(() => {
    element.style.setProperty('--side-panel-height', `${sidePanel.element.offsetHeight}px`);
    element.style.setProperty('--top-right-height', `${topRight.offsetHeight}px`);
    element.style.setProperty('--dialogue-height', `${dialogue.element.offsetHeight}px`);
    fitHudColumns();
  });
  for (const observed of [sidePanel.element, topRight, topLeft, chat.element, chatAbove, party.element, objectives.element, dialogue.element, shop.element, storage.element, market.element, questInfo.element, crafting.element, contractBoard.element, settings.element, skillGuideWindow.element, itemSourcesWindow.element]) panelObserver.observe(observed);

  if (app.developer) {
    void import('../dev/devTools.ts').then(({ createDevTools }) => {
      if (unmounted) return;
      devTools = createDevTools(connection, world);
      element.append(devTools.element);
    });
  }

  requestAnimationFrame(() => {
    renderer.resize();
    if (world.zone) onZoneChanged();
    refreshGuidance();
    frameHandle = requestAnimationFrame(loop);
  });

  return {
    element,
    unmount: () => {
      unmounted = true;
      devTools?.dispose();
      cancelAnimationFrame(frameHandle);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      panelObserver.disconnect();
      compactLandscape.removeEventListener('change', fitHudColumns);
      window.clearTimeout(cameraHintTimer);
      chat.dispose();
      document.documentElement.style.removeProperty('--ui-scale');
      combatOverlay.dispose();
      dialogue.dispose();
      shop.dispose();
      crafting.dispose();
      storage.dispose();
      skillGuideWindow.dispose();
      market.dispose();
      contractBoard.dispose();
      party.dispose();
      social.dispose();
      worldMap.dispose();
      settings.dispose();
      stopSettings();
      tramRide.dispose();
      activity.dispose();
      menu.dispose();
      stopInventoryModes();
      sidePanel.dispose();
      renderer.dispose();
    },
  };
}
