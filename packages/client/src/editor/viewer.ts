import {
  findContentIssues,
  GAME_CONTENT,
  issuesFromMessages,
  landOrigin,
  LAYOUT_CHOICES,
  MAX_TERRAIN_HEIGHT,
  LAYOUT_SOURCES,
  type DistrictId,
  type GameContent,
  type LandMap,
  type LevelId,
  type PlanIssue,
  type ResolvedLevel,
  type TileKindId,
  type TilePoint,
} from '@containment/shared';
import type { Object3D } from 'three';
import type { ActiveZone } from '../state/worldState.ts';
import { contentWith, type EditedDistrict } from './contentWith.ts';
import { EditorDocument } from './document.ts';
import { EditController, type PaletteEntry } from './editController.ts';
import { addEntry, type HeightMode } from './edits.ts';
import { boundsOf, hitsAt, landHitsAt, landPointsOf, landStepBounds } from './hitTest.ts';
import { footprintOf, modelOf } from './itemModels.ts';
import { districtAtLevelTile, levelIssues, levelPlan, originOf, tileImageOf } from './levelView.ts';
import { LandPalette, landBrushHint, Palette, paletteEntries } from './palette.ts';
import { PlanCanvas, planDrawList, type PlanShape } from './planCanvas.ts';
import { landLevel, previewZone, zoneOfLevel } from './previewLevel.ts';
import { PreviewView, type EditPointer } from './previewView.ts';
import { PropertiesPanel } from './propertiesPanel.ts';
import { saveDistrict, saveLand } from './saveClient.ts';
import { PLAN_LAYERS, readViewState, writeViewState, type PlanLayer, type ViewState } from './viewState.ts';

const LEVEL_PREFIX = 'level:';
const LAND_PREFIX = 'land:';
const ORIGIN: TilePoint = { x: 0, y: 0 };

const element = <K extends keyof HTMLElementTagNameMap>(tag: K, attributes: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
};

const isTyping = (target: EventTarget | null): boolean => target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement;

export interface ViewerServices {
  readonly base: GameContent;
  readonly document: EditorDocument;
  liveContent(): GameContent;
  wholeContent(): GameContent;
  messages(): readonly string[];
  refreshChecks(): void;
}

const scopeOf = (view: ViewState): string => view.level ?? (view.land === undefined ? view.district : LAND_PREFIX + view.land);

function start(root: HTMLElement, services: ViewerServices): void {
  const { base, document: editorDocument } = services;
  const known = new Set([...base.districts.keys()].sort());
  const levels = new Set([...base.levels.keys()]);
  const lands = new Set([...base.lands.keys()].sort());
  let state: ViewState = readViewState(location.search, known, levels, lands);
  let editing = false;

  const bar = element('header', { class: 'bar' });
  const title = element('h1', {}, 'Region editor');
  const scopeSelect = element('select', { 'aria-label': 'District, level or land' });
  const levelGroup = element('optgroup', { label: 'Levels' });
  for (const id of levels) levelGroup.append(element('option', { value: `${LEVEL_PREFIX}${id}` }, base.levels.get(id)?.name ?? id));
  const districtGroup = element('optgroup', { label: 'Districts' });
  for (const id of known) districtGroup.append(element('option', { value: id }, base.districts.get(id)?.name ?? id));
  const landGroup = element('optgroup', { label: 'Land' });
  for (const id of lands) landGroup.append(element('option', { value: LAND_PREFIX + id }, id));
  scopeSelect.append(levelGroup, districtGroup, landGroup);
  const roomSelect = element('select', { 'aria-label': 'Room' });
  const viewButtons = (['split', '2d', '3d'] as const).map((mode) => {
    const button = element('button', { type: 'button', 'data-view': mode }, mode === 'split' ? 'Split' : mode.toUpperCase());
    button.addEventListener('click', () => update({ view: mode }));
    return button;
  });
  viewButtons[0]?.setAttribute('title', 'Show the plan and the 3D view side by side');
  viewButtons[1]?.setAttribute('title', 'Show only the top-down plan');
  viewButtons[2]?.setAttribute('title', 'Show only the 3D view');
  const editToggle = element('button', { type: 'button', class: 'edit-toggle', 'aria-pressed': 'false', title: 'Turn editing on to move, add and paint things' }, 'Edit map');
  const helpButton = element('button', { type: 'button', class: 'help-toggle', title: 'Keyboard shortcuts and how-to (?)', 'aria-label': 'Help' }, '?');
  const layerBox = element('div', { class: 'layers' });
  const layerInputs = new Map<PlanLayer, HTMLInputElement>();
  for (const layer of PLAN_LAYERS) {
    const label = element('label');
    const input = element('input', { type: 'checkbox' });
    input.addEventListener('change', () => update({ layers: PLAN_LAYERS.filter((each) => layerInputs.get(each)?.checked) }));
    layerInputs.set(layer, input);
    label.append(input, layer);
    layerBox.append(label);
  }
  const readout = element('div', { class: 'readout' });
  bar.append(title, scopeSelect, roomSelect, ...viewButtons, editToggle, helpButton, layerBox, readout);

  const tools = element('div', { class: 'tools', hidden: '' });
  const TOOL_INFO = {
    select: { label: 'Select', key: 'V', tip: 'Click to pick things on the plan, drag to move them' },
    paint: { label: 'Paint', key: 'B', tip: 'Drag across the plan to paint floor tiles' },
    erase: { label: 'Erase', key: 'E', tip: 'Drag across the plan to remove painted tiles' },
    height: { label: 'Height', key: 'H', tip: 'Drag across the plan to raise, lower or level the ground' },
    land: { label: 'Land', key: 'L', tip: 'Draw land plan steps: click points for polygons and lines, drag for rectangles' },
  } as const;
  const toolButtons = (['select', 'paint', 'erase', 'height', 'land'] as const).map((tool) => {
    const info = TOOL_INFO[tool];
    const button = element('button', { type: 'button', 'data-tool': tool, title: `${info.tip} (${info.key})` });
    button.append(info.label, element('kbd', {}, info.key));
    button.addEventListener('click', () => {
      controller.setPending(null);
      controller.tool = tool;
      refreshEditing();
    });
    return button;
  });
  const brushLabel = element('label', { class: 'brush' });
  const brush = element('select', { 'aria-label': 'Paint tile' });
  brush.append(...LAYOUT_CHOICES.tiles.map((tile) => element('option', { value: tile }, tile)));
  brush.value = 'hazard';
  brush.addEventListener('change', () => {
    controller.brush = brush.value as TileKindId;
    refreshEditing();
  });
  brushLabel.append('Tile', brush);
  const heightLabel = element('label', { class: 'brush' });
  const heightMode = element('select', { 'aria-label': 'Height brush' });
  heightMode.append(
    element('option', { value: 'raise' }, 'Raise one step'),
    element('option', { value: 'lower' }, 'Lower one step'),
    element('option', { value: 'level' }, 'Level to step'),
    element('option', { value: 'reset' }, 'Reset to the steps'),
  );
  const heightLevel = element('input', { type: 'number', min: '0', max: String(MAX_TERRAIN_HEIGHT), step: '1', value: '1', 'aria-label': 'Step to level to' });
  heightMode.addEventListener('change', () => {
    controller.heightMode = heightMode.value as HeightMode;
    refreshEditing();
  });
  heightLevel.addEventListener('change', () => {
    controller.heightLevel = Math.max(0, Math.min(MAX_TERRAIN_HEIGHT, Math.round(Number(heightLevel.value) || 0)));
    heightLevel.value = String(controller.heightLevel);
    refreshEditing();
  });
  heightLabel.append('Ground', heightMode, heightLevel);
  const separator = (): HTMLElement => element('span', { class: 'separator', 'aria-hidden': 'true' });
  const undo = element('button', { type: 'button', title: 'Undo the last change (Ctrl+Z)' }, 'Undo');
  const redo = element('button', { type: 'button', title: 'Redo what you undid (Ctrl+Shift+Z or Ctrl+Y)' }, 'Redo');
  const check = element('button', { type: 'button', title: 'Re-run the world design checks on your edits' }, 'Check');
  const save = element('button', { type: 'button', class: 'save', title: 'Write your changes to the layout files (Ctrl+S)' }, 'Save');
  const dirty = element('span', { class: 'dirty', role: 'status' });
  const banner = element('div', { class: 'banner', role: 'status', 'aria-live': 'polite' });
  tools.append(...toolButtons, brushLabel, heightLabel, separator(), undo, redo, separator(), check, save, dirty, banner);

  const help = element('dialog', { class: 'help', 'aria-label': 'Editor help' });
  const helpClose = element('button', { type: 'button', class: 'help-close', 'aria-label': 'Close help' }, 'Close');
  const helpBody = element('div');
  const helpSection = (heading: string, rows: readonly (readonly [string, string])[]): HTMLElement => {
    const section = element('section');
    const list = element('dl');
    for (const [keys, what] of rows) list.append(element('dt', {}, keys), element('dd', {}, what));
    section.append(element('h3', {}, heading), list);
    return section;
  };
  helpBody.append(
    element('h2', {}, 'Using the region editor'),
    element('p', {}, 'Pick a level or district at the top and press Edit map. Drag things from the catalogue on the right straight into the 3D view. Click something in 3D to select it, drag it to move it, and use the buttons that float above it to rotate, copy or remove it. Rooms and floor paint are edited on the 2D plan. Save writes your changes to the layout files.'),
    helpSection('In the 3D view', [
      ['Drag a thing', 'Move it'],
      ['Drag empty space', 'Orbit the camera'],
      ['Right-drag', 'Pan the camera'],
      ['Mouse wheel', 'Zoom'],
      ['Drag from catalogue', 'Place a new thing; red means it cannot go there'],
    ]),
    helpSection('Tools', [
      ['V', 'Select and move'],
      ['B', 'Paint floor tiles'],
      ['E', 'Erase painted tiles'],
      ['H', 'Raise, lower or level the ground; a drop of two steps becomes cliff'],
      ['L', 'Draw land, in a land or a level with land'],
      ['/', 'Search things to add'],
    ]),
    helpSection('Selection', [
      ['Click again', 'Cycle through things stacked on one tile'],
      ['Arrow keys', 'Nudge one tile'],
      ['R', 'Rotate'],
      ['Ctrl+D', 'Duplicate'],
      ['Delete', 'Remove'],
      ['Esc', 'Deselect or stop placing'],
      ['Shift+click', 'Keep placing the same thing'],
    ]),
    helpSection('Land', [
      ['Click, Enter', 'Add polygon or line points, then finish (or double-click)'],
      ['Drag', 'Draw a rectangle, round or octagon shape, a ramp or a gate'],
      ['Drag a point', 'Move one point of the selected step'],
      ['Alt+click', 'Add a point on the nearest edge of the selected step'],
      ['Delete', 'Remove the selected point or step'],
    ]),
    helpSection('General', [
      ['Ctrl+Z', 'Undo'],
      ['Ctrl+Shift+Z', 'Redo'],
      ['Ctrl+S', 'Save'],
      ['Mouse wheel', 'Zoom the plan'],
      ['Drag', 'Pan the plan (right-drag while editing)'],
      ['F', 'Fit the whole plan in view'],
      ['?', 'Show this help'],
    ]),
  );
  help.append(helpClose, helpBody);
  helpClose.addEventListener('click', () => help.close());
  help.addEventListener('click', (event) => {
    if (event.target === help) help.close();
  });
  const toggleHelp = (): void => {
    if (help.open) help.close();
    else help.showModal();
  };
  helpButton.addEventListener('click', toggleHelp);

  const views = element('main', { class: 'views' });
  const planHost = element('div');
  const canvas = element('canvas', { id: 'plan' });
  planHost.append(canvas);
  const preview = element('section', { id: 'preview', 'aria-label': '3D view' });
  const side = element('aside', { class: 'side', hidden: '' });
  views.append(planHost, preview, side);

  const issuePanel = element('section', { class: 'issues-panel', 'aria-label': 'Issues' });
  const issueHeading = element('h2');
  const issueList = element('ul', { class: 'issues' });
  issuePanel.append(issueHeading, issueList);
  root.append(bar, tools, views, issuePanel, help);

  const plan = new PlanCanvas(canvas);
  const preview3d = new PreviewView(preview);
  const controller = new EditController(editorDocument, state.district);
  const properties = new PropertiesPanel(base, controller);
  let refreshQueued = 0;
  const refreshEditing = (): void => {
    if (refreshQueued) return;
    refreshQueued = window.requestAnimationFrame(() => {
      refreshQueued = 0;
      refreshEditingNow();
    });
  };

  const palette = new Palette(
    paletteEntries(base),
    (entry) => {
      controller.setPending(entry);
      refreshEditing();
    },
    (entry) => {
      catalogueDrag = entry;
      if (!entry) showPlacement(null, null);
    },
  );
  const landPalette = new LandPalette(base, controller.landBrush, (brush) => {
    controller.landBrush = brush;
    controller.landDraft = null;
    refreshEditing();
  });
  controller.landBrush = landPalette.current();
  side.append(palette.root, landPalette.root, properties.root);

  const previewControls = element('div', { class: 'preview-controls' });
  const gameAngle = element('button', { type: 'button' }, 'Game angle');
  gameAngle.addEventListener('click', () => preview3d.gameAngle());
  const survey = element('button', { type: 'button', 'aria-pressed': 'false' }, 'Survey light');
  survey.addEventListener('click', () => {
    const on = survey.getAttribute('aria-pressed') !== 'true';
    survey.setAttribute('aria-pressed', String(on));
    preview3d.setSurvey(on);
  });
  preview3d.setHd(state.hd === true);
  const hd = element('button', { type: 'button', 'aria-pressed': String(preview3d.hd), title: 'HD mode: material grain, highlights, ambient occlusion, lit edges and floor reflections' }, 'HD');
  hd.addEventListener('click', () => {
    const on = !preview3d.hd;
    preview3d.setHd(on);
    hd.setAttribute('aria-pressed', String(on));
    state = { ...state, hd: on };
    history.replaceState(null, '', writeViewState(state));
  });
  previewControls.append(hd, survey, gameAngle);
  preview.append(previewControls);

  let cameraKey = '';
  const cameraKeyOf = (view: ViewState): string => `${view.yaw},${view.pitch},${view.zoom},${view.focus?.x},${view.focus?.y}`;
  preview3d.onCamera((camera) => {
    state = { ...state, ...camera };
    cameraKey = cameraKeyOf(state);
    history.replaceState(null, '', writeViewState(state));
  });

  let notice = '';
  let noticeTimer = 0;
  const announce = (text: string): void => {
    notice = text;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => {
      notice = '';
      refreshEditing();
    }, 4000);
  };

  let shapes: PlanShape[] = [];
  let issues: PlanIssue[] = [];
  let content = services.liveContent();
  let whole: GameContent | null = null;
  let pointerOrigin: TilePoint = ORIGIN;

  const inLand = (): boolean => state.level === undefined && state.land !== undefined;
  const inLevel = (): boolean => state.level !== undefined || inLand();
  const wholeNow = (): GameContent => {
    whole ??= services.wholeContent();
    return whole;
  };
  let landShown: { readonly land: LandMap; readonly level: ResolvedLevel } | null = null;
  const landLevelNow = (id: string): ResolvedLevel | undefined => {
    const land = wholeNow().lands.get(id);
    if (!land) return undefined;
    if (landShown?.land !== land) landShown = { land, level: landLevel(land, id) };
    return landShown.level;
  };
  const levelNow = (): ResolvedLevel | undefined => (state.level ? wholeNow().levels.get(state.level) : state.land ? landLevelNow(state.land) : undefined);
  const districtNow = () => content.districts.get(state.district);
  const editOrigin = (): TilePoint => {
    const level = levelNow();
    return inLevel() && level ? originOf(level, controller.district) : ORIGIN;
  };

  const computeIssues = (): void => {
    const level = levelNow();
    issues = level ? levelIssues(wholeNow(), level, services.messages()) : issuesFromMessages(wholeNow(), state.district, services.messages());
  };

  const computeShapes = (): void => {
    const level = levelNow();
    shapes = level ? levelPlan(wholeNow(), level, state.layers, issues) : planDrawList(content, state.district, state.layers, issues);
  };

  const roomAt = (tile: TilePoint): string | undefined => {
    const rooms = districtNow()?.rooms ?? {};
    return Object.entries(rooms).filter(([, rect]) => tile.x >= rect.x && tile.y >= rect.y && tile.x < rect.x + rect.width && tile.y < rect.y + rect.height).sort(([, a], [, b]) => a.width * a.height - b.width * b.height)[0]?.[0];
  };

  plan.onHover((tile) => {
    const level = levelNow();
    const here = shapes.filter((shape) => shape.kind === 'mark' && tile.x >= shape.x && tile.y >= shape.y && tile.x < shape.x + shape.width && tile.y < shape.y + shape.height).map((shape) => shape.label ?? '');
    if (level) {
      const found = districtAtLevelTile(wholeNow(), level, tile);
      readout.textContent = [`${tile.x},${tile.y}`, found ? `${found.districtId} ${found.local.x},${found.local.y}` : '', ...here].filter(Boolean).join(' · ');
      return;
    }
    const room = roomAt(tile);
    const rect = room ? districtNow()?.rooms?.[room] : undefined;
    readout.textContent = [`${tile.x},${tile.y}`, room && rect ? `${room} +${tile.x - rect.x},+${tile.y - rect.y}` : '', ...here].filter(Boolean).join(' · ');
  });
  plan.onClick((tile) => update({ focus: tile }));
  const localOf = (tile: TilePoint): { readonly districtId: DistrictId; readonly local: TilePoint } | null => {
    const level = levelNow();
    if (!level) return { districtId: controller.district, local: tile };
    const found = districtAtLevelTile(wholeNow(), level, tile);
    return found ? { districtId: found.districtId, local: found.local } : null;
  };
  const modifiersOf = (event?: { shiftKey: boolean; ctrlKey: boolean; metaKey?: boolean; altKey?: boolean }) => ({ shift: event?.shiftKey ?? false, ctrl: (event?.ctrlKey ?? false) || (event?.metaKey ?? false), alt: event?.altKey ?? false });
  const landShift = (): TilePoint => {
    const landPlan = controller.landPlan();
    const offset = landPlan ? landOrigin(landPlan) : ORIGIN;
    return { x: -offset.x, y: -offset.y };
  };
  const toPlan = (tile: TilePoint): TilePoint => {
    const shift = landShift();
    return { x: tile.x - shift.x, y: tile.y - shift.y };
  };
  const landSelected = (): boolean => controller.selection?.kind === 'landStep' || controller.selection?.kind === 'landVertex';
  const editDown = (tile: TilePoint, modifiers: { shift: boolean; ctrl: boolean; alt?: boolean }): boolean => {
    if (controller.tool === 'land' || (controller.tool === 'select' && controller.onlyLand)) {
      pointerOrigin = landShift();
      controller.pointerDown(toPlan(tile), modifiers);
      return true;
    }
    const found = localOf(tile);
    const landPlan = controller.tool === 'select' && state.layers.includes('land') ? controller.landPlan() : null;
    const selection = controller.selection;
    const onSelectedLand =
      landPlan !== null &&
      selection !== null &&
      (selection.kind === 'landStep' || selection.kind === 'landVertex') &&
      (modifiers.alt === true || landHitsAt(landPlan, toPlan(tile)).some((hit) => hit.kind === 'landVertex' && hit.index === selection.index));
    if (landPlan && (onSelectedLand || !found)) {
      pointerOrigin = landShift();
      controller.selectLand(toPlan(tile), modifiers);
      return true;
    }
    if (!found) return false;
    const level = levelNow();
    if (level) controller.setDistrict(found.districtId);
    pointerOrigin = level ? originOf(level, found.districtId) : ORIGIN;
    controller.pointerDown(found.local, modifiers);
    return true;
  };
  const editMove = (tile: TilePoint): void => controller.pointerMove({ x: tile.x - pointerOrigin.x, y: tile.y - pointerOrigin.y });
  const editUp = (tile: TilePoint): void => controller.pointerUp({ x: tile.x - pointerOrigin.x, y: tile.y - pointerOrigin.y });
  plan.onPointer('down', (tile, event) => void editDown(tile, modifiersOf(event)));
  plan.onPointer('move', editMove);
  plan.onPointer('up', editUp);
  plan.onDoubleClick(() => {
    if (editing && controller.landDraft) controller.key('Enter', {});
  });

  let hoverGhost: { readonly box: { x: number; y: number; width: number; height: number }; readonly ok: boolean; readonly entry: PaletteEntry } | null = null;
  let placeProblem = '';
  let checkedKey = '';
  const placementAt = (entry: PaletteEntry, tile: TilePoint): string => {
    const found = localOf(tile);
    if (!found) return 'That spot is outside every district.';
    const result = addEntry(editorDocument.layout(found.districtId), entry.collection, entry.entry, found.local);
    return result.ok ? '' : result.reason;
  };
  const showPlacement = (entry: PaletteEntry | null, tile: TilePoint | null): void => {
    if (!entry || !tile) {
      if (hoverGhost) {
        hoverGhost = null;
        placeProblem = '';
        checkedKey = '';
        refreshEditing();
      }
      return;
    }
    const key = `${entry.label}@${tile.x},${tile.y}`;
    if (key === checkedKey) return;
    checkedKey = key;
    placeProblem = placementAt(entry, tile);
    const size = footprintOf(entry);
    hoverGhost = { box: { x: tile.x, y: tile.y, width: size.width, height: size.height }, ok: placeProblem === '', entry };
    refreshEditing();
  };
  let catalogueDrag: PaletteEntry | null = null;

  preview3d.setEditPointer(null);
  const editPointer3d: EditPointer = {
    down: (tile, event) => {
      if (controller.tool === 'paint' || controller.tool === 'erase' || controller.tool === 'height' || controller.tool === 'land' || controller.onlyLand) return editDown(tile, modifiersOf(event));
      if (controller.tool !== 'select') return false;
      const found = localOf(tile);
      if (!found) return false;
      const top = hitsAt(editorDocument.layout(found.districtId), editorDocument.district(found.districtId), found.local)[0];
      if (top?.kind !== 'entry') return false;
      if (controller.selection?.kind !== 'entry' || found.districtId !== controller.district) controller.select(null);
      editDown(tile, modifiersOf(event));
      return controller.dragging;
    },
    move: editMove,
    up: editUp,
    click: (tile, event) => {
      if (!editDown(tile, modifiersOf(event))) return;
      editUp(tile);
      if (controller.tool !== 'add') showPlacement(null, null);
      else checkedKey = '';
    },
    hover: (tile) => showPlacement(controller.tool === 'add' ? controller.pending : null, tile),
  };

  preview.addEventListener('dragover', (event) => {
    if (!editing || !catalogueDrag) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    showPlacement(catalogueDrag, preview3d.tileAt(event.clientX, event.clientY));
  });
  preview.addEventListener('dragleave', (event) => {
    if (event.relatedTarget instanceof Node && preview.contains(event.relatedTarget)) return;
    showPlacement(null, null);
  });
  preview.addEventListener('drop', (event) => {
    const entry = catalogueDrag;
    if (!editing || !entry) return;
    event.preventDefault();
    const tile = preview3d.tileAt(event.clientX, event.clientY);
    showPlacement(null, null);
    if (!tile) return;
    controller.setPending(entry);
    if (editDown(tile, { shift: event.shiftKey, ctrl: false })) editUp(tile);
    if (controller.tool === 'add' && !event.shiftKey) controller.setPending(null);
  });

  const worldTools = element('div', { class: 'world-tools', hidden: '' });
  const worldName = element('span', { class: 'world-name' });
  const worldButton = (label: string, tip: string, run: () => void): HTMLButtonElement => {
    const button = element('button', { type: 'button', title: tip }, label);
    button.addEventListener('pointerdown', (event) => event.stopPropagation());
    button.addEventListener('click', run);
    return button;
  };
  worldTools.append(
    worldName,
    worldButton('Rotate', 'Turn it a quarter (R)', () => controller.key('r', {})),
    worldButton('Duplicate', 'Make a copy next to it (Ctrl+D)', () => controller.key('d', { ctrl: true })),
    worldButton('Delete', 'Remove it (Delete)', () => controller.key('Delete', {})),
  );
  preview.append(worldTools);
  preview3d.onFrame(() => {
    const anchor = editing && controller.selection?.kind === 'entry' && !controller.dragging ? preview3d.overlay.selectionAnchor() : null;
    const spot = anchor ? preview3d.project(anchor) : null;
    worldTools.hidden = !spot?.visible;
    if (!spot?.visible) return;
    const half = worldTools.offsetWidth / 2 + 6;
    const x = Math.min(Math.max(spot.x, half), Math.max(half, preview.clientWidth - half));
    const y = Math.max(spot.y, worldTools.offsetHeight + 6);
    worldTools.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  });

  const renderIssues = (): void => {
    issueList.replaceChildren();
    issuePanel.dataset.empty = String(issues.length === 0);
    if (issues.length === 0) {
      issueHeading.textContent = 'No issues: this map passes the world design checks.';
      return;
    }
    issueHeading.textContent = `${issues.length} issue${issues.length === 1 ? '' : 's'} to fix${issues.some((issue) => issue.tile) ? '. Click one to jump to it.' : ''}`;
    for (const issue of issues) {
      const item = element('li');
      if (issue.tile) {
        const tile = issue.tile;
        const jump = element('button', { type: 'button', title: 'Show this tile on the plan' });
        jump.append(element('span', { class: 'issue-tile' }, `${tile.x},${tile.y}`), issue.message);
        jump.addEventListener('click', () => update({ focus: tile }));
        item.append(jump);
      } else item.textContent = issue.message;
      issueList.append(item);
    }
  };

  const refreshPreview = (now: boolean): void => {
    const zoneNow = (): ActiveZone => {
      const level = levelNow();
      return level ? zoneOfLevel(wholeNow(), level) : previewZone(content, state.district);
    };
    if (now) {
      preview3d.show(zoneNow());
      preview3d.markIssues(issues.flatMap((issue) => (issue.tile ? [issue.tile] : [])));
    } else preview3d.queueUpdate(zoneNow);
  };

  const refreshTiles = (): void => {
    const level = levelNow();
    plan.setTiles(level ? tileImageOf(level) : null);
  };

  const selectionName = (): string => {
    const selection = controller.selection;
    if (selection?.kind !== 'entry') return '';
    const ref = selection.ref;
    if (ref.collection === 'anchors') return ref.name;
    const entry = (editorDocument.layout(controller.district)[ref.collection] as readonly Record<string, unknown>[])[ref.index];
    if (!entry) return '';
    const id = entry.object ?? entry.npc ?? entry.creature ?? entry.prefab ?? entry.assembly ?? entry.kind;
    const known = typeof id === 'string' ? (base.worldObjects.get(id)?.name ?? base.npcs.get(id)?.name ?? base.creatures.get(id)?.name) : undefined;
    return known ?? (typeof id === 'string' ? id : ref.collection === 'lights' ? 'Light' : ref.collection);
  };

  const draggedModel = (): { readonly key: string; build(): Object3D | null } | undefined => {
    const selection = controller.selection;
    if (selection?.kind !== 'entry' || selection.ref.collection === 'anchors') return undefined;
    const collection = selection.ref.collection;
    const entry = (editorDocument.layout(controller.district)[collection] as readonly Record<string, unknown>[])[selection.ref.index];
    if (!entry) return undefined;
    const key = `drag:${collection}:${JSON.stringify(entry)}`;
    return { key, build: () => modelOf({ collection, label: key, entry }) };
  };

  const draggedInstance = (): string | null => {
    const selection = controller.selection;
    if (selection?.kind !== 'entry' || selection.ref.collection !== 'objects') return null;
    const id = editorDocument.layout(controller.district).objects[selection.ref.index]?.id;
    return typeof id === 'string' ? id : null;
  };

  const refreshEditingNow = (): void => {
    if (hoverGhost && !catalogueDrag && controller.tool !== 'add') {
      hoverGhost = null;
      placeProblem = '';
      checkedKey = '';
    }
    editToggle.setAttribute('aria-pressed', String(editing));
    tools.hidden = !editing;
    side.hidden = !editing;
    views.dataset.editing = String(editing);
    plan.setEditing(editing);
    for (const button of toolButtons) {
      const tool = button.dataset.tool;
      button.setAttribute('aria-pressed', String(controller.tool === tool));
      button.hidden = tool === 'land' ? controller.land === null : inLand() && tool !== 'select';
    }
    palette.root.hidden = inLand() || controller.tool === 'land';
    landPalette.root.hidden = controller.tool !== 'land';
    views.dataset.tool = controller.tool;
    brushLabel.hidden = controller.tool !== 'paint';
    heightLabel.hidden = controller.tool !== 'height';
    heightLevel.hidden = controller.heightMode !== 'level';
    palette.setActive(controller.tool === 'add' ? controller.pending : null);
    undo.disabled = !editorDocument.canUndo();
    redo.disabled = !editorDocument.canRedo();
    const districtName = (id: DistrictId): string => base.districts.get(id)?.name ?? id;
    const unsaved = [...editorDocument.dirtyLands().map((id) => 'land ' + id), ...editorDocument.dirtyIds().map(districtName)];
    dirty.textContent = unsaved.length === 0 ? 'All changes saved' : `Unsaved changes in ${unsaved.join(', ')}`;
    dirty.dataset.unsaved = String(unsaved.length > 0);
    editToggle.dataset.unsaved = String(unsaved.length > 0);
    save.disabled = unsaved.length === 0;
    save.textContent = unsaved.length > 1 ? `Save all (${unsaved.length})` : 'Save';
    const buildError = editorDocument.buildError(controller.district);
    const problem = buildError ?? (controller.status || '');
    const hint = (): string => {
      if (controller.tool === 'add' && controller.pending) return `Click the plan to place ${controller.pending.name ?? controller.pending.label}. Shift+click to place more; Esc to stop.`;
      if (controller.tool === 'paint') return `Drag across the plan to paint ${brush.value}. Ctrl+Z undoes a whole stroke.`;
      if (controller.tool === 'erase') return 'Drag across the plan to remove painted tiles.';
      if (controller.tool === 'height') return 'Drag across the plan to change the ground. Walkable ground two steps above its neighbour becomes cliff. Ctrl+Z undoes a whole stroke.';
      if (controller.tool === 'land') return landBrushHint(controller.landBrush) + (controller.landDraft ? ' ' + controller.landDraft.length + ' point' + (controller.landDraft.length === 1 ? '' : 's') + ' so far.' : '');
      if (landSelected()) return 'Drag the step or one of its points to reshape it. Alt+click adds a point, Delete removes the point or step, arrow keys nudge it.';
      if (controller.onlyLand) return 'Click land on the plan to select a step, or press L to draw a new one.';
      const where = inLevel() ? ` Editing ${districtName(controller.district)}; clicks pick the district under the pointer.` : '';
      if (controller.selection) return `Drag or use the arrow keys to move it. R rotates, Ctrl+D duplicates, Delete removes, Esc deselects.${where}`;
      return `Click anything on the plan to select it, or pick something to add from the panel on the right.${where}`;
    };
    banner.textContent = problem || notice || hint();
    banner.dataset.kind = problem ? 'error' : notice ? 'ok' : '';
    const layout = editorDocument.layout(controller.district);
    const district = editorDocument.district(controller.district);
    const landPlan = controller.landPlan();
    const landWork = controller.tool === 'land' || landSelected();
    const origin = landWork ? landShift() : editOrigin();
    const selected = controller.selection;
    const landStep = landPlan && selected && (selected.kind === 'landStep' || selected.kind === 'landVertex') ? landPlan.steps[selected.index] : undefined;
    const landBox = landStep && selected ? (selected.kind === 'landVertex' ? { ...(landPointsOf(landStep)?.points[selected.vertex] ?? { x: 0, y: 0 }), width: 1, height: 1 } : landStepBounds(landStep)) : null;
    const local = editing && selected ? (landBox ?? boundsOf(layout, district, selected)) : null;
    const draftPoints = controller.landDraft;
    const brushLine = controller.landBrush.step === 'line';
    const selectedPoints = landStep ? landPointsOf(landStep) : null;
    const pathOf = (points: readonly TilePoint[], line: boolean) => points.map((point) => ({ x: point.x + origin.x + (line ? 0.5 : 0), y: point.y + origin.y + (line ? 0.5 : 0) }));
    const path = editing && draftPoints ? { points: pathOf(draftPoints, brushLine), closed: false } : editing && selectedPoints ? { points: pathOf(selectedPoints.points, selectedPoints.kind === 'line'), closed: selectedPoints.kind === 'polygon' } : null;
    plan.showPath(path?.points ?? null, path?.closed);
    preview3d.overlay.showPath(path?.points ?? null, path?.closed);
    const shift = <T extends { x: number; y: number }>(box: T | null): T | null => (box ? { ...box, x: box.x + origin.x, y: box.y + origin.y } : null);
    plan.showSelection(shift(local), shift(controller.ghost));
    preview3d.setEditPointer(editing ? editPointer3d : null);
    preview3d.overlay.showSelection(shift(local), controller.selection?.kind === 'entry');
    const dragGhost = shift(controller.ghost);
    preview3d.hideObject(dragGhost ? draggedInstance() : null);
    if (dragGhost) preview3d.overlay.showGhost(dragGhost, true, draggedModel());
    else if (editing && hoverGhost) {
      const ghostEntry = hoverGhost.entry;
      preview3d.overlay.showGhost(hoverGhost.box, hoverGhost.ok, { key: ghostEntry.label, build: () => modelOf(ghostEntry) });
    } else preview3d.overlay.showGhost(null, true);
    worldName.textContent = selectionName();
    if (editing && hoverGhost) {
      const name = hoverGhost.entry.name ?? hoverGhost.entry.label;
      banner.textContent = placeProblem ? `Can't place ${name} here: ${placeProblem.replace(/^Cannot place there: /, '')}` : catalogueDrag ? `Drop to place ${name}.` : `Click to place ${name}. Shift+click to place more; Esc to stop.`;
      banner.dataset.kind = placeProblem ? 'error' : '';
    }
    properties.render(layout, landPlan);
  };

  let shownScope = '';
  let shownLayers = '';
  let shownRoom: string | undefined;

  function update(change: Partial<ViewState>, drop: readonly ('level' | 'land')[] = []): void {
    const before = scopeOf(state);
    const { level, land, ...rest } = { ...state, ...change };
    state = { ...rest, ...(level === undefined || drop.includes('level') ? {} : { level }), ...(land === undefined || drop.includes('land') ? {} : { land }) };
    if (scopeOf(state) !== before) {
      const { room: _room, focus: _focus, ...rest } = state;
      state = rest;
      if (!state.level) controller.setDistrict(state.district);
    }
    render();
  }

  function render(): void {
    history.replaceState(null, '', writeViewState(state));
    const level = levelNow();
    const landId = state.level ? level?.definition.land?.plan.id : state.land;
    controller.setLand(landId !== undefined && lands.has(landId) ? landId : null, inLand());
    scopeSelect.value = state.level ? LEVEL_PREFIX + state.level : state.land ? LAND_PREFIX + state.land : state.district;
    const district = districtNow();
    roomSelect.hidden = Boolean(level);
    roomSelect.replaceChildren(element('option', { value: '' }, 'Whole district'), ...Object.keys(district?.rooms ?? {}).map((room) => element('option', { value: room }, room)));
    roomSelect.value = state.room ?? '';
    for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === state.view));
    views.dataset.view = state.view;
    for (const [layer, input] of layerInputs) input.checked = state.layers.includes(layer);
    preview3d.showActors(state.layers.includes('npcs'));
    preview3d.showRoofs(state.layers.includes('roofs'));
    const scope = scopeOf(state);
    const layersKey = state.layers.join(',');
    if (scope !== shownScope || layersKey !== shownLayers) {
      const fresh = scope !== shownScope;
      if (fresh) computeIssues();
      computeShapes();
      shownScope = scope;
      shownLayers = layersKey;
      if (fresh) {
        renderIssues();
        refreshTiles();
        plan.show([]);
        refreshPreview(true);
        cameraKey = '';
      }
    }
    plan.show(shapes, state.focus);
    if (state.room !== shownRoom) {
      shownRoom = state.room;
      const rect = state.room === undefined ? undefined : district?.rooms?.[state.room];
      if (rect && !level) plan.fitRect(rect);
    }
    plan.mark(state.focus ?? null);
    if (cameraKeyOf(state) !== cameraKey) {
      cameraKey = cameraKeyOf(state);
      const roomRect = level || state.room === undefined ? undefined : district?.rooms?.[state.room];
      preview3d.look(state.focus || !roomRect ? state : { ...state, focus: { x: roomRect.x + Math.floor(roomRect.width / 2), y: roomRect.y + Math.floor(roomRect.height / 2) } });
    }
    refreshEditing();
  }

  let planQueued = 0;
  editorDocument.onChange((change) => {
    content = services.liveContent();
    whole = null;
    if (!inLevel() && (change.kind === 'land' || change.id !== state.district)) {
      refreshEditing();
      return;
    }
    planQueued ||= window.requestAnimationFrame(() => {
      planQueued = 0;
      computeShapes();
      if (inLevel()) refreshTiles();
      plan.show(shapes);
    });
    refreshPreview(false);
    refreshEditing();
  });
  controller.onChange(refreshEditing);

  const runChecks = (): void => {
    banner.textContent = 'Checking…';
    window.setTimeout(() => {
      services.refreshChecks();
      whole = null;
      computeIssues();
      computeShapes();
      renderIssues();
      plan.show(shapes);
      preview3d.markIssues(issues.flatMap((issue) => (issue.tile ? [issue.tile] : [])));
      refreshEditing();
    }, 20);
  };

  const saveAll = async (): Promise<void> => {
    const landIds = editorDocument.dirtyLands();
    const ids = editorDocument.dirtyIds();
    if (ids.length === 0 && landIds.length === 0) return;
    banner.textContent = `Saving ${[...landIds, ...ids].join(', ')}…`;
    let failure = '';
    const saved: string[] = [];
    for (const id of landIds) {
      const landPlan = editorDocument.landPlan(id);
      const outcome = await saveLand(id, landPlan);
      if (!outcome.ok) {
        failure = `Could not save land ${id}: ${outcome.error}`;
        break;
      }
      editorDocument.markLandSaved(id, landPlan);
      saved.push(id);
    }
    for (const id of failure ? [] : ids) {
      const layout = editorDocument.layout(id);
      const outcome = await saveDistrict(id, layout);
      if (!outcome.ok) {
        failure = `Could not save ${id}: ${outcome.error}`;
        break;
      }
      editorDocument.markSaved(id, layout);
      saved.push(base.districts.get(id)?.name ?? id);
    }
    controller.status = failure;
    if (saved.length > 0) announce(`Saved ${saved.join(', ')}.`);
    runChecks();
  };

  editToggle.addEventListener('click', () => {
    editing = !editing;
    if (!editing) controller.select(null);
    refreshEditing();
  });
  undo.addEventListener('click', () => controller.key('z', { ctrl: true }));
  redo.addEventListener('click', () => controller.key('z', { ctrl: true, shift: true }));
  check.addEventListener('click', runChecks);
  save.addEventListener('click', () => void saveAll());

  window.addEventListener('keydown', (event) => {
    if (isTyping(event.target) || help.open) return;
    const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
    if (plain && (event.key === '?' || (event.code === 'Slash' && event.shiftKey))) {
      event.preventDefault();
      toggleHelp();
      return;
    }
    if (plain && event.key.toLowerCase() === 'f' && !event.shiftKey) {
      plan.fit();
      return;
    }
    if (!editing) return;
    if (plain && event.key === '/') {
      event.preventDefault();
      palette.focus();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      void saveAll();
      return;
    }
    if (controller.key(event.key, { ctrl: event.ctrlKey || event.metaKey, shift: event.shiftKey })) event.preventDefault();
  });
  window.addEventListener('beforeunload', (event) => {
    if (editorDocument.dirtyIds().length > 0 || editorDocument.dirtyLands().length > 0) event.preventDefault();
  });

  scopeSelect.addEventListener('change', () => {
    const value = scopeSelect.value;
    if (value.startsWith(LEVEL_PREFIX)) update({ level: value.slice(LEVEL_PREFIX.length) as LevelId }, ['land']);
    else if (value.startsWith(LAND_PREFIX)) update({ land: value.slice(LAND_PREFIX.length) }, ['level']);
    else update({ district: value }, ['level', 'land']);
  });
  roomSelect.addEventListener('change', () => {
    const room = roomSelect.value;
    const rect = room === '' ? undefined : districtNow()?.rooms?.[room];
    if (!rect) {
      const { room: _room, ...rest } = state;
      state = rest;
      render();
      return;
    }
    update({ room, focus: { x: rect.x + Math.floor(rect.width / 2), y: rect.y + Math.floor(rect.height / 2) } });
  });

  render();
}

export function startViewer(root: HTMLElement): void {
  const editorDocument = new EditorDocument(LAYOUT_SOURCES);
  const touched = new Set<DistrictId>();
  editorDocument.onChange((change) => {
    if (change.kind === 'district') touched.add(change.id);
  });
  const edits = (): Map<DistrictId, EditedDistrict> => new Map([...touched].map((id) => [id, { district: editorDocument.district(id), layout: editorDocument.layout(id) }]));
  let messages: readonly string[] = findContentIssues(GAME_CONTENT);
  const services: ViewerServices = {
    base: GAME_CONTENT,
    document: editorDocument,
    liveContent: () =>
      touched.size === 0 ? GAME_CONTENT : { ...GAME_CONTENT, districts: new Map([...GAME_CONTENT.districts, ...[...touched].map((id) => [id, editorDocument.district(id)] as const)]) },
    wholeContent: () => contentWith(GAME_CONTENT, edits(), undefined, undefined, editorDocument.editedLands()),
    messages: () => messages,
    refreshChecks: () => {
      messages = findContentIssues(contentWith(GAME_CONTENT, edits(), undefined, undefined, editorDocument.editedLands()));
    },
  };
  start(root, services);
}
