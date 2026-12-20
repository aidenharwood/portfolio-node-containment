import { isConstrained } from '../state/deviceBudget.ts';
import { h, isTextEntry, type Screen } from '../ui/dom.ts';
import { Explorer, STILL, type MoveIntent } from './explorer.ts';
import { formatCount, formatScale, ResolutionGovernor } from './frameBudget.ts';
import type { Island } from './island.ts';
import { loadIsland } from './islandLoader.ts';
import { PointRenderer } from './pointRenderer.ts';
import './style.css';

const LOOK_PER_PIXEL = 0.0024;
const TOUCH_LOOK_PER_PIXEL = 0.006;
const STICK_RADIUS = 56;
const SCALE_STEP = 2 ** 0.25;

interface Stick {
  readonly pointer: number;
  readonly originX: number;
  readonly originY: number;
  x: number;
  y: number;
}

export function createGrainholmScreen(exit: () => void): Screen {
  const constrained = isConstrained();
  const canvas = h('canvas', { className: 'gh-view', ariaLabel: 'Grainholm, a point cloud island' });
  const progressBar = h('div', { className: 'gh-progress-fill' });
  const stage = h('p', { className: 'gh-stage', role: 'status' }, 'Preparing the island…');
  const loading = h(
    'div',
    { className: 'gh-loading panel' },
    h('p', { className: 'eyebrow' }, 'Experimental world'),
    h('h2', {}, 'Grainholm'),
    h('p', {}, 'An island stored as points, not polygons. For every pixel the renderer searches a shared tree of points for the one that lands there, so the cost follows the screen, not the island, and every grain is made of grains.'),
    h('div', { className: 'gh-progress' }, progressBar),
    stage,
  );
  const stats = h('pre', { className: 'gh-stats panel', ariaLive: 'off' });
  const flyButton = h('button', { type: 'button', className: 'button', onclick: () => toggleFlight() }, 'Fly');
  const shadowButton = h('button', { type: 'button', className: 'button', onclick: () => toggleShadows() }, 'Shadows');
  const detailButton = h('button', { type: 'button', className: 'button', onclick: () => toggleDetail() }, 'Detail');
  const upButton = h('button', { type: 'button', className: 'button gh-touch-only' }, 'Jump');
  const actions = h(
    'div',
    { className: 'gh-actions' },
    h('button', { type: 'button', className: 'button', ariaLabel: 'Shrink', onclick: () => resize(1 / SCALE_STEP) }, '−'),
    h('button', { type: 'button', className: 'button', ariaLabel: 'Grow', onclick: () => resize(SCALE_STEP) }, '+'),
    flyButton,
    upButton,
    shadowButton,
    detailButton,
  );
  const hint = h(
    'p',
    { className: 'gh-hint' },
    constrained
      ? 'Left thumb moves · right thumb looks · − and + shrink and grow'
      : 'Click to look · WASD move · Shift sprint · Space jump · F fly · Wheel or [ ] shrink and grow · Esc frees the mouse',
  );
  const knob = h('div', { className: 'gh-knob' });
  const stickRing = h('div', { className: 'gh-stick' }, knob);
  const element = h(
    'section',
    { className: 'gh', dataset: { state: 'loading' } },
    canvas,
    h(
      'header',
      { className: 'gh-header panel' },
      h('div', {}, h('p', { className: 'eyebrow' }, 'Experimental · point cloud'), h('h1', {}, 'Grainholm')),
      h('button', { type: 'button', className: 'button ghost', onclick: () => exit() }, 'Worlds'),
    ),
    stats,
    actions,
    hint,
    stickRing,
    loading,
  );

  let renderer: PointRenderer | null = null;
  let explorer: Explorer | null = null;
  let island: Island | null = null;
  let frame = 0;
  let last = 0;
  let statsAge = 0;
  let framesCounted = 0;
  let shadows = !constrained;
  let fullDetail = false;
  let disposed = false;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const governor = new ResolutionGovernor(constrained ? 0.4 : 0.6, { lowest: 0.25, highest: Math.min(pixelRatio, constrained ? 1 : 1.5), targetMs: 1000 / 50 });
  const keys = new Set<string>();
  let stick: Stick | null = null;
  let lookPointer: { id: number; x: number; y: number } | null = null;
  let jumpHeld = false;

  const load = loadIsland((fraction, label) => {
    progressBar.style.width = `${Math.round(fraction * 100)}%`;
    stage.textContent = label;
  });
  load.island.then(start, (error: unknown) => fail(error instanceof Error ? error.message : String(error)));

  function start(built: Island): void {
    if (disposed) return;
    try {
      island = built;
      renderer = new PointRenderer(canvas, built);
      explorer = new Explorer(built, built.water, built.spawn);
    } catch (error) {
      fail(error instanceof Error ? error.message : String(error));
      return;
    }
    loading.remove();
    element.dataset.state = 'ready';
    syncButtons();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function fail(reason: string): void {
    if (disposed) return;
    element.dataset.state = 'failed';
    stage.textContent = reason;
    progressBar.style.width = '0';
  }

  function intent(): MoveIntent {
    if (!explorer) return STILL;
    const held = (...codes: string[]) => codes.some((code) => keys.has(code));
    let forward = (held('KeyW', 'ArrowUp') ? 1 : 0) - (held('KeyS', 'ArrowDown') ? 1 : 0);
    let strafe = (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0);
    if (stick) {
      forward -= stick.y / STICK_RADIUS;
      strafe += stick.x / STICK_RADIUS;
    }
    const jumping = held('Space') || jumpHeld;
    const sinking = held('KeyC', 'ControlLeft', 'ControlRight');
    return {
      forward: Math.max(-1, Math.min(1, forward)),
      strafe: Math.max(-1, Math.min(1, strafe)),
      rise: (jumping ? 1 : 0) - (sinking ? 1 : 0),
      sprint: held('ShiftLeft', 'ShiftRight'),
      jump: jumping,
    };
  }

  function tick(now: number): void {
    frame = requestAnimationFrame(tick);
    if (!renderer || !explorer || !island) return;
    const elapsed = now - last;
    last = now;
    explorer.update(elapsed / 1000, intent());
    if (!fullDetail) governor.record(elapsed);
    const resolution = fullDetail ? Math.min(pixelRatio, 1.5) : governor.resolution;
    renderer.render(explorer.view, { resolution, shadows, time: now / 1000 });
    framesCounted++;
    statsAge += elapsed;
    if (statsAge >= 500) {
      showStats((framesCounted * 1000) / statsAge);
      statsAge = 0;
      framesCounted = 0;
    }
  }

  function showStats(fps: number): void {
    if (!renderer || !explorer || !island) return;
    const { width, height } = renderer.drawingSize;
    const s = island.stats;
    stats.textContent = [
      `${Math.round(fps)} fps · ${width}×${height}`,
      `Scale ${formatScale(explorer.scale)} · ${explorer.flying ? 'flying' : 'walking'}`,
      `Stored ${formatCount(s.uniqueNodes)} cells · ${(s.bytes / 1048576).toFixed(0)} MB`,
      `Points at 1 mm: ${formatCount(s.pointsAtMillimetre)}`,
      `${s.instances} placed from ${s.propPieces + s.capVariants} shared pieces`,
    ].join('\n');
  }

  function syncButtons(): void {
    flyButton.textContent = explorer?.flying ? 'Walk' : 'Fly';
    upButton.textContent = explorer?.flying ? 'Up' : 'Jump';
    shadowButton.ariaPressed = String(shadows);
    shadowButton.textContent = shadows ? 'Shadows on' : 'Shadows off';
    detailButton.ariaPressed = String(fullDetail);
    detailButton.textContent = fullDetail ? 'Detail full' : 'Detail auto';
  }

  function toggleFlight(): void {
    explorer?.toggleFlight();
    syncButtons();
  }

  function toggleShadows(): void {
    shadows = !shadows;
    syncButtons();
  }

  function toggleDetail(): void {
    fullDetail = !fullDetail;
    syncButtons();
  }

  function resize(factor: number): void {
    explorer?.resize(factor);
    if (explorer) showStats(0);
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (isTextEntry(event.target)) return;
    if (event.code === 'KeyF' && !event.repeat) toggleFlight();
    else if ((event.code === 'BracketLeft' || event.code === 'Minus') && !event.repeat) resize(1 / SCALE_STEP);
    else if ((event.code === 'BracketRight' || event.code === 'Equal') && !event.repeat) resize(SCALE_STEP);
    keys.add(event.code);
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  };
  const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
  const onBlur = () => {
    keys.clear();
    stick = null;
    lookPointer = null;
    stickRing.classList.remove('active');
  };
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    resize(event.deltaY > 0 ? 1 / SCALE_STEP : SCALE_STEP);
  };
  const onPointerDown = (event: PointerEvent) => {
    if (!explorer) return;
    if (event.pointerType === 'mouse') {
      if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
        const request = canvas.requestPointerLock() as unknown;
        if (request instanceof Promise) request.catch(() => undefined);
      }
      lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      return;
    }
    const bounds = canvas.getBoundingClientRect();
    if (!stick && event.clientX - bounds.left < bounds.width * 0.45) {
      stick = { pointer: event.pointerId, originX: event.clientX, originY: event.clientY, x: 0, y: 0 };
      stickRing.style.left = `${event.clientX - bounds.left}px`;
      stickRing.style.top = `${event.clientY - bounds.top}px`;
      knob.style.transform = 'translate(-50%, -50%)';
      stickRing.classList.add('active');
    } else if (!lookPointer) lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!explorer) return;
    if (document.pointerLockElement === canvas) {
      explorer.look(event.movementX * LOOK_PER_PIXEL, -event.movementY * LOOK_PER_PIXEL);
      return;
    }
    if (stick && event.pointerId === stick.pointer) {
      const dx = event.clientX - stick.originX;
      const dy = event.clientY - stick.originY;
      const length = Math.hypot(dx, dy);
      const clamp = length > STICK_RADIUS ? STICK_RADIUS / length : 1;
      stick.x = dx * clamp;
      stick.y = dy * clamp;
      knob.style.transform = `translate(calc(-50% + ${stick.x}px), calc(-50% + ${stick.y}px))`;
    } else if (lookPointer && event.pointerId === lookPointer.id) {
      const rate = event.pointerType === 'mouse' ? LOOK_PER_PIXEL : TOUCH_LOOK_PER_PIXEL;
      explorer.look((event.clientX - lookPointer.x) * rate, -(event.clientY - lookPointer.y) * rate);
      lookPointer.x = event.clientX;
      lookPointer.y = event.clientY;
    }
  };
  const onPointerUp = (event: PointerEvent) => {
    if (stick && event.pointerId === stick.pointer) {
      stick = null;
      stickRing.classList.remove('active');
    }
    if (lookPointer && event.pointerId === lookPointer.id) lookPointer = null;
  };
  const holdUp = (held: boolean) => (event: PointerEvent) => {
    event.preventDefault();
    jumpHeld = held;
  };

  upButton.addEventListener('pointerdown', holdUp(true));
  upButton.addEventListener('pointerup', holdUp(false));
  upButton.addEventListener('pointercancel', holdUp(false));
  upButton.addEventListener('pointerleave', holdUp(false));
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    element,
    unmount() {
      disposed = true;
      load.cancel();
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      renderer?.dispose();
    },
  };
}
