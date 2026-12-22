import { MEGASTRUCTURE_DROP, type WorldObjectModel } from '@containment/shared';
import { STEP_HEIGHT } from '../../render/world/worldScale.ts';
import type { ModelBuilder, Paint, Point } from '../builder.ts';
import type { Row } from '../frame.ts';
import { barrel, byFacing, curve, disc, hoop, hull, panelAt, patch, pipe, slab, slabLook, type Finish, type Panel, type SlabLook } from '../hardware.ts';
import {
  AMBER, chevronRow, cuboid, DARK, east, ENAMEL, floor, glint, LIFT, lit, north, OBSIDIAN, of, pane, ringAt, RUST, skin, SOFT, south, STEEL,
} from '../scenery.ts';
import { fitted, mark, script } from '../signage.ts';
import { lump, rock } from './growth.ts';
import { blink, both, buzz, diceOf, prop, slide as drift, spin, sway, type PropDesign, type PropMotion } from './kit.ts';
import { beacon, plate } from './parts.ts';
import { facing, SIDES } from './sites.ts';

const FOOTING = -MEGASTRUCTURE_DROP * STEP_HEIGHT;
const SLAB: Finish = { face: of('enamelDark'), top: of('enamelDeep'), under: of('graphiteLight'), side: of('graphiteLight') };

const lengthways = (look: Finish, extra: SlabLook = {}): SlabLook => slabLook(look, { front: null, back: null, ...extra });
const crossways = (look: Finish, extra: SlabLook = {}): SlabLook => slabLook(look, { left: null, right: null, ...extra });
const alongZ = (x: number, y: number, z: number): Panel => panelAt([x, y, z], [0, 1, 0], [1, 0, 0]);

const bridgeHalf = (b: ModelBuilder, from: number): void => {
  const mid = (0.5 + from) / 2;
  slab(b, [-0.5, -0.14, -0.5], [0.5, 0.03, 0.5], 0, lengthways(DARK, { left: of('enamel'), right: null }));
  for (const [near, far] of [[from + 0.02, mid - 0.02], [mid + 0.02, 0.48]] as const) slab(b, [-0.34, 0.03, near], [0.45, 0.0625, far], 0, slabLook(STEEL, { bottom: null, top: skin('tread', 'steelLight', 1.6) }));
  glint(b, floor(0.48, 0.03, 0), [0, 0], [0.04, 0.94], 'dimCyan');
  const kerb = Math.max(from, -0.28);
  slab(b, [-0.5, 0.03, kerb], [-0.36, 0.17, 0.5], 0, lengthways(AMBER));
  chevronRow(b, alongZ(-0.43, 0.17, (0.5 + kerb) / 2), [0, 0], Math.round((0.5 - kerb) * 5), [(0.5 - kerb) / Math.round((0.5 - kerb) * 5), 0.14], of('graphiteDeep'));
  slab(b, [-0.5, 0.82, kerb], [-0.39, 0.9, 0.5], 0, lengthways(ENAMEL));
  slab(b, [-0.465, 0.46, kerb], [-0.425, 0.51, 0.5], 0, lengthways(STEEL));
  slab(b, [-0.485, 0.17, 0.08], [-0.405, 0.82, 0.16], 0, slabLook(DARK, { top: null, bottom: null }));
  slab(b, [-0.42, -0.6, -0.5], [-0.34, -0.14, 0.5], 0, lengthways(DARK, { top: null, bottom: null }));
  slab(b, [-0.5, -0.66, -0.5], [-0.26, -0.58, 0.5], 0, lengthways(SOFT));
  slab(b, [-0.49, -0.58, -0.03], [-0.27, -0.14, 0.03], 0, slabLook(SOFT, { top: null, bottom: null }));
};

const bridgeSpan = prop((b) => bridgeHalf(b, -0.5));

const bridgeEnd = (side: 1 | -1): PropDesign => prop((b, moving) => {
  b.at({ scale: [side, 1, 1] }, () => {
    bridgeHalf(b, -0.34);
    slab(b, [-0.34, 0.03, -0.5], [0.5, 0.07, -0.36], 0, slabLook(AMBER, { bottom: null, right: null }));
    chevronRow(b, floor(0.08, 0.07, -0.43), [0, 0], 5, [0.168, 0.14], of('graphiteDeep'));
    slab(b, [-0.5, -1.5, -0.5], [0.5, -0.14, -0.14], 0, slabLook(SLAB, { right: null }));
    slab(b, [-0.5, -0.36, -0.14], [0.5, -0.24, -0.06], 0, slabLook(DARK, { right: null }));
    slab(b, [-0.5, 0.03, -0.5], [-0.28, 0.24, -0.28], 0, slabLook(DARK));
    slab(b, [-0.48, 0.24, -0.48], [-0.3, 1.02, -0.3], 0.025, slabLook(ENAMEL));
    slab(b, [-0.5, 1.02, -0.5], [-0.28, 1.08, -0.28], 0, slabLook(DARK));
    for (const panel of [south(-0.39, 0.66, -0.3), north(-0.39, 0.66, -0.48), east(-0.3, 0.66, -0.39)]) glint(b, panel, [0, 0], [0.05, 0.46], 'amber');
  });
  moving([-0.39 * side, 1.08, -0.39], blink(3, 0, -0.5), (part) => slab(part, [-0.07, 0, -0.07], [0.07, 0.1, 0.07], 0.02, slabLook({ face: lit('amber'), top: lit('amber'), under: lit('amber'), side: lit('amber') })));
});

const catwalk = (b: ModelBuilder, from: number): void => {
  for (const x of [-0.2, 0.2]) slab(b, [x - 0.17, 0.02, from], [x + 0.17, 0.0625, 0.48], 0, slabLook(STEEL, { top: skin('tread', 'steelLight', 2) }));
  slab(b, [-0.07, -0.44, -0.5], [0.07, 0.0, 0.5], 0, lengthways(DARK));
  slab(b, [-0.14, -0.5, -0.5], [0.14, -0.42, 0.5], 0, lengthways(SOFT));
  for (const z of [-0.2, 0.3]) slab(b, [-0.42, -0.06, z - 0.04], [0.42, 0.02, z + 0.04], 0, slabLook(DARK));
  b.mirror(() => {
    slab(b, [0.4, -0.06, from], [0.46, 0.12, 0.5], 0, lengthways(AMBER, { back: AMBER.face }));
    slab(b, [0.41, 0.74, from], [0.46, 0.8, 0.5], 0, lengthways(STEEL, { back: STEEL.face }));
    slab(b, [0.42, 0.4, from], [0.45, 0.44, 0.5], 0, lengthways(STEEL));
    slab(b, [0.41, 0.12, 0.06], [0.45, 0.74, 0.12], 0, slabLook(DARK));
  });
};

const catwalkSpan = prop((b) => catwalk(b, -0.5));

const catwalkEnd = prop((b, moving) => {
  catwalk(b, -0.36);
  slab(b, [-0.46, -0.16, -0.5], [0.46, 0.0625, -0.36], 0, slabLook(AMBER));
  chevronRow(b, floor(0, 0.0625, -0.43), [0, 0], 5, [0.18, 0.13], of('graphiteDeep'));
  for (const x of [-0.42, 0.42]) slab(b, [x - 0.05, 0.0625, -0.48], [x + 0.05, 0.96, -0.36], 0.015, slabLook(ENAMEL));
  moving([0, 0.96, -0.42], blink(1.5, 0, -0.4), (part) => {
    for (const x of [-0.42, 0.42]) slab(part, [x - 0.05, 0, -0.06], [x + 0.05, 0.06, 0.06], 0, lit('green'));
  });
});

const bufferStop = (side: 1 | -1): PropDesign => prop((b, moving) => {
  b.at({ scale: [side, 1, 1] }, () => {
    slab(b, [-0.5, 0, -0.46], [0.5, 0.12, -0.22], 0, slabLook(DARK, { right: null }));
    for (const x of [-0.26, 0.18]) {
      slab(b, [x - 0.06, 0, -0.22], [x + 0.06, 0.12, 0.44], 0, slabLook(DARK));
      slab(b, [x - 0.055, 0.12, 0.08], [x + 0.055, 0.78, 0.2], 0, slabLook(STEEL));
      pipe(b, [[x, 0.12, -0.36], [x, 0.7, 0.12]], { radius: 0.055, sides: 4, paint: of('hazard') });
      barrel(b, [x, 0.6, 0.34], [x, 0.6, 0.48], [[0, 0.07, of('graphite')], [0.4, 0.07, of('graphite')], [0.41, 0.14, of('rubber')], [1, 0.14, of('rubber')]], { sides: 9, end: of('graphiteLight') });
    }
    slab(b, [-0.5, 0.44, 0.2], [0.5, 0.78, 0.34], 0.02, slabLook(ENAMEL));
    for (const panel of [south(0, 0.61, 0.34), north(0, 0.61, 0.2)]) chevronRow(b, panel, [0, 0], 3, [0.3, 0.3], of('scarlet'));
    slab(b, [0.38, 0, -0.02], [0.5, 1.18, 0.18], 0, slabLook(DARK, { right: null }));
    slab(b, [0.3, 1.18, -0.04], [0.5, 1.56, 0.2], 0, slabLook(SOFT, { right: null }));
    slab(b, [0.27, 1.56, -0.08], [0.5, 1.62, 0.3], 0, slabLook(DARK, { right: null }));
    for (const panel of [south(0.42, 1.37, 0.2), north(0.42, 1.37, -0.04)]) patch(b, panel, [0, 0], [0.16, 0.24], of('scarletDeep'), LIFT);
  });
  moving([0.45 * side, 1.37, 0.08], buzz(0.4), (part) => {
    for (const panel of [south(0, 0, 0.12), north(0, 0, -0.12)]) glint(part, panel, [0, 0], [0.1, 0.18], 'red', LIFT * 3);
  });
});

const trackEndBoard = prop((b, moving) => {
  for (const x of [-0.32, 0.32]) {
    slab(b, [x - 0.1, 0, -0.16], [x + 0.1, 0.08, 0.16], 0, slabLook(DARK));
    slab(b, [x - 0.04, 0.08, -0.04], [x + 0.04, 0.84, 0.04], 0, slabLook(STEEL));
  }
  slab(b, [-0.49, 0.8, -0.05], [0.49, 1.48, 0.05], 0.02, slabLook(ENAMEL));
  for (const panel of [south(0, 1.14, 0.05), north(0, 1.14, -0.05)]) {
    for (const y of [-0.27, 0.27]) chevronRow(b, panel, [0, y], 7, [0.13, 0.1], of('hazard'));
    script(b, panel, 'STOP', { size: fitted('STOP', 0.8, 0.3), weight: 0.075, lift: LIFT }, of('scarlet'));
  }
  slab(b, [-0.12, 1.48, -0.05], [0.12, 1.52, 0.05], 0, slabLook(DARK));
  moving([0, 1.52, 0], blink(2.4), (part) => beacon(part, [0, 0, 0], 'red', 0.045));
});

const DECK = 5;

const guideway = (b: ModelBuilder, x0: number, x1: number, caps: readonly [Paint | null, Paint | null] = [null, null]): void => {
  const [mid, long] = [(x0 + x1) / 2, x1 - x0];
  hull(b, [x0, x1].map((x): Row => [[x, DECK + 0.5, -0.75], [x, DECK + 0.3, -0.75], [x, DECK, -0.5], [x, DECK, 0.5], [x, DECK + 0.3, 0.75], [x, DECK + 0.5, 0.75]]), byFacing(DARK), caps);
  patch(b, floor(mid, DECK + 0.5, 0), [0, 0], [long, 1.1], of('steel'), LIFT);
  patch(b, floor(mid, DECK + 0.5, 0), [0, 0], [long, 0.34], of('graphiteDeep'), LIFT * 2);
  glint(b, floor(mid, DECK + 0.5, 0), [0, 0], [long, 0.16], 'cyan', LIFT * 3);
  for (const way of [1, -1]) {
    slab(b, [x0, DECK + 0.5, way > 0 ? 0.6 : -0.75], [x1, DECK + 0.76, way > 0 ? 0.75 : -0.6], 0, crossways(ENAMEL));
    const flank = panelAt([mid, DECK + 0.62, way * 0.75], [0, 0, way]);
    for (let light = 0; light < Math.round(long / 1.6); light++) glint(b, flank, [-long / 2 + 0.8 + light * 1.6, 0], [0.34, 0.06], 'pink');
    patch(b, panelAt([mid, DECK + 0.4, way * 0.75], [0, 0, way]), [0, 0], [long, 0.05], of('steelLight'), LIFT);
  }
  for (let tie = 0; tie < Math.round(long); tie++) for (const z of [-0.36, 0.36]) slab(b, [x0 + tie + 0.42, DECK + 0.5, z - 0.16], [x0 + tie + 0.58, DECK + 0.54, z + 0.16], 0, slabLook(DARK, { bottom: null }));
  for (let light = 0; light < Math.round(long / 2); light++) glint(b, panelAt([x0 + 1 + light * 2, DECK, 0], [0, -1, 0]), [0, 0], [0.18, 0.7], 'amber');
};

const maglevPylon = prop((b, moving, variant) => {
  slab(b, [-0.76, FOOTING, -0.76], [0.76, 0.3, 0.76], 0.04, slabLook(SLAB, { bottom: null }));
  for (const side of SIDES) chevronRow(b, facing(side, 0.16, 0.76), [0, 0], 7, [0.2, 0.16], of('hazard'));
  const ring = (y: number, x: number, z: number, cut: number): Row => [[x, y, z - cut], [x - cut, y, z], [cut - x, y, z], [-x, y, z - cut], [-x, y, cut - z], [cut - x, y, -z], [x - cut, y, -z], [x, y, cut - z]];
  hull(b, [ring(0.3, 0.56, 0.56, 0.18), ring(0.7, 0.44, 0.44, 0.15), ring(3.9, 0.4, 0.4, 0.14), ring(4.4, 0.44, 0.52, 0.12), ring(DECK, 0.6, 0.72, 0.1)], (out, band) => (band === 0 || band > 2 ? DARK : ENAMEL)[out[1] > 0.4 ? 'top' : Math.abs(out[0]) > 0.6 ? 'under' : 'face']);
  for (const panel of [south(0, 2.3, 0.44), north(0, 2.3, -0.44)]) {
    patch(b, panel, [0, 0], [0.26, 2.9], of('graphiteDeep'), LIFT);
    glint(b, panel, [0, 0], [0.08, 2.7], 'cyan', LIFT * 2);
  }
  for (const panel of [east(0.44, 2.2, 0), panelAt([-0.44, 2.2, 0], [-1, 0, 0])]) {
    script(b, panel, 'AC', { y: 0.5, size: 0.26, weight: 0.055, lift: LIFT }, of('plum'));
    script(b, panel, String((variant % 8) + 1), { y: 0.0, size: 0.44, weight: 0.09, lift: LIFT }, of('graphite'));
  }
  guideway(b, -1, 1);
  moving([0, DECK + 0.76, 0.675], blink(1.8), (part) => beacon(part, [0, 0, 0], 'red', 0.05));
});

const pulse = (from: number, to: number, rate: number): PropMotion => (part, time, seed) => {
  const share = (((time * rate + seed * 0.31) % 1) + 1) % 1;
  part.position.x += from + (to - from) * share;
  part.scale.set(Math.max(0.02, Math.min(1, Math.min(share, 1 - share) * 8)), 1, 1);
};

const maglevSpan = prop((b, moving) => {
  guideway(b, -4, 4);
  for (const z of [-0.52, 0.52]) {
    pipe(b, [[-4, DECK - 0.96, z], [4, DECK - 0.96, z]], { radius: 0.06, sides: 4, paint: of('steel') });
    pipe(b, Array.from({ length: 11 }, (_, step): Point => [-4 + step * 0.8, step % 2 ? DECK - 0.94 : DECK + 0.02, z]), { radius: 0.045, sides: 4, paint: of('steelLight') });
  }
  for (let brace = 0; brace < 5; brace++) pipe(b, [[-3.2 + brace * 1.6, DECK - 0.96, -0.52], [-3.2 + brace * 1.6, DECK - 0.96, 0.52]], { radius: 0.04, sides: 3, paint: of('steel') });
  moving([0, DECK + 0.5, 0], pulse(-3.6, 3.6, 0.22), (part) => glint(part, floor(0, 0, 0), [0, 0], [0.8, 0.18], 'cold', LIFT * 4));
});

const maglevSpanEnd = prop((b, moving, variant) => {
  const dice = diceOf(variant + 4);
  guideway(b, -4, 0.9, [null, of('graphiteDeep')]);
  for (const z of [-0.52, 0.52]) {
    pipe(b, [[-4, DECK - 0.96, z], [0.2, DECK - 0.96, z], [0.7, DECK - 1.3, z * 1.2]], { radius: 0.06, sides: 4, paint: of('steel'), caps: of('graphiteDeep') });
    pipe(b, Array.from({ length: 6 }, (_, step): Point => [-4 + step * 0.8, step % 2 ? DECK - 0.94 : DECK + 0.02, z]), { radius: 0.045, sides: 4, paint: of('steelLight') });
  }
  for (let shard = 0; shard < 6; shard++) {
    const z = -0.6 + shard * 0.24;
    const long = dice(0.2, 0.9);
    b.at({ x: 0.86, y: DECK + dice(0.1, 0.4), z, roll: dice(-0.5, 0.16) }, () => slab(b, [0, -0.03, -0.07], [long, 0.03, 0.07], 0, slabLook(shard % 2 ? DARK : STEEL)));
  }
  b.at({ x: 0.95, y: DECK + 0.3, z: 0.4, roll: -1.1 }, () => {
    slab(b, [0, -0.05, -0.3], [1.1, 0.05, 0.3], 0, slabLook(DARK));
    patch(b, floor(0.55, 0.05, 0), [0, 0], [1.0, 0.4], of('steel'), LIFT);
    patch(b, floor(0.55, 0.05, 0), [0, 0], [1.0, 0.1], of('graphiteDeep'), LIFT * 2);
  });
  for (const [z, drop, reach] of [[-0.5, 1.9, 0.5], [-0.16, 1.2, 0.8], [0.14, 2.3, 0.4], [0.62, 1.5, 0.7]] as const) moving([0.9, DECK + 0.1, z], both(sway('z', 0.06, 0.9, z * 7), sway('x', 0.04, 0.7, z * 3)), (part) => {
    pipe(part, curve([[0, 0, 0], [reach * 0.6, -drop * 0.2, 0], [reach, -drop * 0.7, 0.02], [reach * 0.94, -drop, 0]], 2), { radius: 0.03, sides: 3, paint: of('rubber'), caps: of('ochre') });
  });
  moving([1.3, DECK - 1.62, 0.14], (part, time, seed) => { part.visible = Math.sin(time * 1.3 + seed) > 0.4 && Math.sin(time * 37) > 0; }, (part) => hull(part, [ringAt(0, -0.09, 0, 0.012), ringAt(0, 0, 0, 0.09), ringAt(0, 0.09, 0, 0.012)], () => lit('cold')));
  glint(b, floor(0.7, DECK + 0.5, 0.36), [0, 0], [0.12, 0.12], 'amber', LIFT * 5);
});

const PIPE_Y = 4.125;
const PIPE = 0.8;

const siphonRun = (b: ModelBuilder, x0: number, x1: number, bands: readonly number[]): void => {
  const long = x1 - x0;
  const steps = Math.round(long / 2);
  barrel(b, [x0, PIPE_Y, 0], [x1, PIPE_Y, 0], Array.from({ length: steps }, (_, step) => step).flatMap((step) => [[step / steps + 0.0005, PIPE, of(step % 2 ? 'teal' : 'tealDeep')], [(step + 1) / steps, PIPE, of(step % 2 ? 'teal' : 'tealDeep')]] as const), { sides: 12, flat: true });
  for (const x of bands) {
    barrel(b, [x - 0.24, PIPE_Y, 0], [x + 0.24, PIPE_Y, 0], [[0, PIPE + 0.1, of('steel')], [0.28, PIPE + 0.1, of('steel')], [0.29, PIPE + 0.03, lit('dimGreen')], [0.71, PIPE + 0.03, lit('dimGreen')], [0.72, PIPE + 0.1, of('steel')], [1, PIPE + 0.1, of('steel')]], { sides: 12, flat: true, start: of('graphiteLight'), end: of('graphiteLight') });
  }
};

const siphonTrestle = prop((b, moving, variant) => {
  for (const z of [-1, 1]) {
    for (const x of [-1, 1]) pipe(b, [[x * 0.9, FOOTING, z * 0.78], [x * 0.42, PIPE_Y - PIPE - 0.16, z * 0.66]], { radius: 0.085, sides: 4, paint: of(z > 0 ? 'rustLight' : 'rust') });
    for (const [low, high] of [[0.2, 1.7], [1.7, 3.1]] as const) {
      const reach = (y: number): number => 0.9 - ((y - FOOTING) / (PIPE_Y - PIPE - 0.16 - FOOTING)) * 0.48;
      const depth = (y: number): number => z * (0.78 - ((y - FOOTING) / (PIPE_Y - PIPE - 0.16 - FOOTING)) * 0.12);
      for (const way of [1, -1]) pipe(b, [[way * reach(low), low, depth(low)], [-way * reach(high), high, depth(high)]], { radius: 0.036, sides: 3, paint: of('steel') });
      pipe(b, [[-reach(low), low, depth(low)], [reach(low), low, depth(low)]], { radius: 0.05, sides: 4, paint: of('rust') });
    }
  }
  slab(b, [-0.62, PIPE_Y - PIPE - 0.26, -0.92], [0.62, PIPE_Y - PIPE - 0.04, 0.92], 0.03, slabLook(STEEL));
  for (const z of [-0.8, 0.8]) for (const x of [-0.4, 0.4]) slab(b, [x - 0.08, PIPE_Y - PIPE - 0.04, z - 0.1], [x + 0.08, PIPE_Y - 0.2, z + 0.1], 0, slabLook(RUST));
  siphonRun(b, -1, 1, [0]);
  const plaque = facing([0, 1], 1.7, 0.72);
  plate(b, plaque, [0, 0], [0.5, 0.36], 0.05, of('hazard'), 0.05);
  script(b, plaque, `T${(variant % 8) + 1}`, { size: 0.22, weight: 0.05, lift: 0.06 }, of('graphiteDeep'));
  moving([0, PIPE_Y + PIPE + 0.1, 0], blink(1.2), (part) => beacon(part, [0, 0, 0], 'green', 0.06));
});

const drip = (fall: number, rate: number, phase: number): PropMotion => (part, time, seed) => {
  const share = (((time * rate + phase + seed * 0.41) % 1) + 1) % 1;
  part.position.y -= share * share * fall;
  part.visible = share < 0.96;
};

const siphonPipe = prop((b, moving, variant) => {
  const dice = diceOf(variant * 7 + 5);
  siphonRun(b, -4, 4, [-2.5, 2.5]);
  for (const x of [-4, 4]) barrel(b, [x - 0.09, PIPE_Y, 0], [x + 0.09, PIPE_Y, 0], [[0, PIPE + 0.12, of('graphiteLight')], [1, PIPE + 0.12, of('graphiteLight')]], { sides: 12, flat: true, start: of('graphite'), end: of('graphite') });
  for (let clump = 0; clump < 5; clump++) {
    const [x, size] = [dice(-3.4, 3.4), dice(0.3, 0.6)];
    if (Math.abs(x) < 0.8) continue;
    hull(b, lump(dice, [x, PIPE_Y + PIPE * 0.78, dice(-0.24, 0.24)], [size, 0.26, size * 0.8], 6, [[0, 0.9], [0.5, 1], [1, 0.4]]), (out) => of(out[1] > 0.7 ? 'leafLight' : out[0] > 0 ? 'leaf' : 'leafDeep'), [null, of('leafLight')]);
    hull(b, [ringAt(x + 0.1, PIPE_Y - 0.4 - size, 0.82, 0.03), ringAt(x + 0.1, PIPE_Y + 0.5, 0.74, 0.1)], () => of('leafDeep'), [of('leafDeep'), null]);
  }
  barrel(b, [0, PIPE_Y + PIPE - 0.1, 0], [0, PIPE_Y + PIPE + 0.5, 0], [[0, 0.3, of('steel')], [0.3, 0.3, of('steel')], [0.31, 0.12, of('steelLight')], [1, 0.1, of('steelLight')]], { sides: 8, flat: true });
  b.at({ y: PIPE_Y + PIPE + 0.92, pitch: 0.3 }, () => {
    hoop(b, south(0, 0, -0.05), [0.4, 0.52], 0.1, 12, { face: of('scarletLight'), outer: of('scarlet'), inner: of('scarletDeep'), back: of('scarlet') });
    for (const turn of [0, 1.047, 2.094]) b.at({ roll: turn }, () => slab(b, [-0.44, -0.035, -0.035], [0.44, 0.035, 0.035], 0, of('scarlet')));
    barrel(b, [0, 0, -0.08], [0, 0, 0.09], [[0, 0.1, of('steel')], [1, 0.1, of('steel')]], { sides: 7, end: of('steelLight'), start: of('steel') });
  });
  for (const [x, phase] of [[-1.6, 0], [1.2, 0.4], [3.1, 0.75]] as const) moving([x, PIPE_Y - PIPE - 0.04, 0], drip(3, 0.6, phase), (part) => hull(part, [ringAt(0, -0.07, 0, 0.03), ringAt(0, 0, 0, 0.035), ringAt(0, 0.08, 0, 0.008)], () => lit('green')));
});

const ribFoot = prop((b, _moving, variant) => {
  const dice = diceOf(variant * 3 + 1);
  slab(b, [-0.62, FOOTING, -0.46], [0.62, 0.3, 0.46], 0, slabLook(RUST, { bottom: null }));
  slab(b, [-0.74, 0.3, -0.56], [0.74, 0.56, 0.56], 0.05, slabLook(RUST));
  for (const z of [-0.56, 0.56]) for (const x of [-0.5, -0.16, 0.18, 0.52]) disc(b, z > 0 ? south(x, 0.43, z) : north(x, 0.43, z), 0.06, 6, of('steelLight'), LIFT);
  for (let stone = 0; stone < 7; stone++) {
    const angle = stone * 0.9 + dice(-0.2, 0.2);
    rock(b, dice, [Math.cos(angle) * 0.78, -0.06, Math.sin(angle) * 0.72], [dice(0.16, 0.28), dice(0.2, 0.36), dice(0.16, 0.26)], stone % 3 ? SLAB : RUST, 5);
  }
  pipe(b, [[-0.3, 0.5, 0.5], [-0.5, 0.94, 0.62], [-0.44, 1.2, 0.8]], { radius: 0.03, sides: 3, paint: of('rustLight') });
});

const RIB_HALF = 6;
const RIB_RISE = 9.25;
const RIB_STEPS = 26;

const ribArch = prop((b, moving, variant) => {
  const dice = diceOf(variant * 11 + 6);
  const at = (step: number): number => (step / RIB_STEPS) * Math.PI;
  const point = (step: number, inward: number, z: number): Point => {
    const t = at(step);
    const [nx, ny] = [-Math.cos(t) / RIB_HALF, Math.sin(t) / RIB_RISE];
    const norm = Math.hypot(nx, ny);
    return [-Math.cos(t) * RIB_HALF - (nx / norm) * inward, Math.max(0, Math.sin(t) * RIB_RISE - (ny / norm) * inward), z];
  };
  const thick = (step: number): number => 0.55 + (1 - Math.sin(at(step))) * 0.4;
  const gaps = [Math.round(dice(5, 9)), Math.round(dice(12, 15)), Math.round(dice(18, 21))].slice(0, 2 + (variant % 2));
  const chunks: [number, number][] = [];
  let from = 0;
  for (const gap of gaps) {
    chunks.push([from, gap]);
    from = gap + 1;
  }
  chunks.push([from, RIB_STEPS]);
  for (const [start, stop] of chunks) {
    const steps = Array.from({ length: stop - start + 1 }, (_, index) => start + index);
    hull(b, steps.map((step): Row => [point(step, 0, -0.36), point(step, 0, 0.36), point(step, thick(step), 0.3), point(step, thick(step), -0.3)]), (out, band) => of(Math.abs(out[2]) > 0.6 ? ((start + band) % 3 ? 'rust' : 'rustDeep') : out[1] > 0.3 ? 'rustLight' : out[1] < -0.3 ? 'graphite' : 'rust'), [of('graphiteDeep'), of('graphiteDeep')]);
    for (const step of steps.slice(0, -1)) {
      const middle = point(step + 0.5, thick(step) / 2, 0);
      if ((step - start) % 2 === 0) for (const way of [1, -1]) disc(b, panelAt([middle[0], middle[1], way * 0.334], [0, 0, way]), 0.17, 7, of('graphiteDeep'), LIFT);
      else hull(b, [step + 0.36, step + 0.64].map((edge): Row => [point(edge, -0.07, -0.42), point(edge, -0.07, 0.42), point(edge, thick(step) + 0.05, 0.38), point(edge, thick(step) + 0.05, -0.38)]), byFacing(RUST), [of('rustLight'), of('rustDeep')]);
    }
  }
  for (const gap of gaps) pipe(b, [point(gap - 0.4, 0.3, 0), point(gap + 1.4, 0.3, 0)], { radius: 0.09, sides: 5, paint: of('steel') });
  for (const [index, step] of [8.5, 13, 17.5].entries()) {
    const [x, y] = point(step + dice(-0.6, 0.6), thick(step) - 0.04, 0);
    const [wide, drop, look] = [dice(0.6, 1), dice(1.1, 2), [RUST, ENAMEL, STEEL][index]!] as const;
    moving([x, y, 0], both(sway('x', 0.09, 0.6, index), sway('z', 0.05, 0.44, index * 2)), (part) => {
      for (const side of [-wide * 0.4, wide * 0.4]) pipe(part, [[side, 0.1, 0], [side * 0.9, -drop * 0.4, 0]], { radius: 0.025, sides: 3, paint: of('rubber') });
      part.at({ y: -drop * 0.4, roll: 0.14 - index * 0.1 }, () => {
        hull(part, [-0.04, 0.04].map((z): Row => [[-wide / 2, 0, z], [-wide * 0.42, -drop * 0.5, z], [wide * 0.1, -drop * 0.62, z], [wide * 0.5, -drop * 0.4, z], [wide / 2, 0, z]]), byFacing(look), [look.face, look.face]);
        if (index === 1) mark(part, south(0, -drop * 0.24, 0.04), 'directorate', { size: 0.34, weight: 0.075, lift: LIFT }, of('blueDeep'));
      });
    });
  }
});

const RING_CENTRE = 6.25;
const RING_OUTER = 12.22;
const RING_FROM = -0.537;
const RING_STEPS = 40;

const ringFoot = prop((b, moving) => {
  hull(b, [ringAt(0, FOOTING, 0, 1.3, 0.3), ringAt(0, 0.24, 0, 1.3, 0.3)], byFacing(OBSIDIAN));
  hull(b, [ringAt(0, 0.24, 0, 1.26, 0.3), ringAt(0, 0.36, 0, 1.26, 0.3)], () => lit('cyan'));
  hull(b, [ringAt(0, 0.36, 0, 1.38, 0.34), ringAt(0, 0.6, 0, 1.38, 0.34), ringAt(0, 1.0, 0, 1.04, 0.26), ringAt(0, 1.6, 0, 0.8, 0.2)], byFacing(OBSIDIAN), [of('graphiteDeep'), of('obsidianLight')]);
  for (const side of SIDES) b.at({ yaw: Math.atan2(side[0], side[1]) }, () => {
    const slope = panelAt([0, 0.8, 1.215], [0, 0.65, 0.76]);
    glint(b, slope, [0, 0], [0.9, 0.05], 'dimCyan');
    for (const x of [-0.3, 0, 0.3]) glint(b, slope, [x, -0.12], [0.05, 0.12], 'dimCyan');
  });
  moving([0, 1.7, 0], drift('y', 0.1, 0.7), (part) => {
    for (const [x, z] of [[0.95, 0.95], [-0.95, 0.95], [0.95, -0.95], [-0.95, -0.95]] as const) hull(part, [ringAt(x, -0.34, z, 0.015), ringAt(x, 0, z, 0.1), ringAt(x, 0.44, z, 0.015)], byFacing({ face: of('shard'), top: of('shardLight'), under: of('shardDeep'), side: of('shardDeep') }));
  });
});

const ringArch = prop((b, moving) => {
  const angleAt = (step: number): number => RING_FROM + (step / RING_STEPS) * (Math.PI - RING_FROM * 2);
  const section = (step: number, r: number, z: number): Point => [Math.cos(angleAt(step)) * r, RING_CENTRE + Math.sin(angleAt(step)) * r, z];
  const profile = [[RING_OUTER, -0.3], [RING_OUTER, 0.3], [RING_OUTER - 0.3, 0.5], [RING_OUTER - 0.86, 0.5], [RING_OUTER - 1, 0.32], [RING_OUTER - 1, -0.32], [RING_OUTER - 0.86, -0.5], [RING_OUTER - 0.3, -0.5]] as const;
  hull(b, Array.from({ length: RING_STEPS + 1 }, (_, step): Row => profile.map(([r, z]) => section(step, r, z))), (out, band) => {
    const angle = angleAt(band + 0.5);
    const inward = -(out[0] * Math.cos(angle) + out[1] * Math.sin(angle));
    if (inward > 0.95) return lit('cyan');
    if (inward > 0.4) return of('graphiteDeep');
    return of(inward < -0.4 ? 'obsidianLight' : band % 4 === 0 ? 'obsidianLight' : 'obsidian');
  }, [of('graphiteDeep'), of('graphiteDeep')]);
  for (const z of [-0.5, 0.5]) for (let step = 0; step < RING_STEPS; step++) if (step % 4) pipe(b, [section(step + 0.08, RING_OUTER - 0.56, z), section(step + 0.92, RING_OUTER - 0.56, z)], { radius: 0.035, sides: 3, paint: lit('dimCyan') });
  for (let brace = 4; brace < RING_STEPS; brace += 8) hull(b, [brace - 0.24, brace + 0.24].map((step): Row => [section(step, RING_OUTER + 0.14, -0.4), section(step, RING_OUTER + 0.14, 0.4), section(step, RING_OUTER - 0.3, 0.6), section(step, RING_OUTER - 0.84, 0.6), section(step, RING_OUTER - 0.84, -0.6), section(step, RING_OUTER - 0.3, -0.6)]), byFacing(OBSIDIAN), [of('obsidianLight'), of('obsidianLight')]);
  const dice = diceOf(41);
  for (const [rate, from, to] of [[0.05, 1.6, 3.4], [-0.034, 3.4, 5.2]] as const) moving([0, RING_CENTRE, 0], spin(rate, 'z'), (part) => {
    for (let shard = 0; shard < 8; shard++) {
      const [angle, reach, tall] = [shard * 0.785 + dice(-0.3, 0.3), dice(from, to), dice(0.16, 0.34)];
      const z = dice(-0.3, 0.3);
      part.at({ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, z, roll: dice(0, 3), pitch: dice(-0.5, 0.5) }, () => hull(part, [ringAt(0, -tall, 0, 0.012), ringAt(0, 0, 0, tall * 0.36), ringAt(0, tall * 1.3, 0, 0.012)], (out) => (out[0] > 0.4 ? lit('cyan') : of(out[2] > 0 ? 'shardLight' : 'shard'))));
    }
  });
  for (const phase of [0, 0.5]) moving([0, RING_CENTRE, 0], (part, time, seed) => {
    const share = (((time * 0.06 + phase + seed * 0.2) % 1) + 1) % 1;
    part.rotation.z = RING_FROM + share * (Math.PI - RING_FROM * 2);
  }, (part) => {
    for (const [offset, half] of [[-0.05, 0.12], [0, 0.2], [0.05, 0.12]] as const) part.at({ x: Math.cos(offset) * (RING_OUTER - 1.03), y: Math.sin(offset) * (RING_OUTER - 1.03), roll: offset }, () => slab(part, [-0.05, -0.26, -half], [0.0, 0.26, half], 0, lit('cold')));
  });
});

const DISH_TILT = 0.7;

const uplinkDish = prop((b, moving, variant) => {
  slab(b, [-1.36, FOOTING, -1.36], [1.36, 0.26, 1.36], 0.04, slabLook(SLAB, { bottom: null }));
  for (const side of SIDES) chevronRow(b, facing(side, 0.13, 1.36), [0, 0], 12, [0.21, 0.16], of('hazard'));
  hull(b, [ringAt(0, 0.26, 0, 0.8, 0.3), ringAt(0, 0.44, 0, 0.8, 0.3), ringAt(0, 0.7, 0, 0.5, 0.2)], byFacing(DARK), [null, of('graphiteLight')]);
  hull(b, [ringAt(0, 0.66, 0, 0.42, 0.17), ringAt(0, 3.7, 0, 0.32, 0.13)], byFacing(ENAMEL));
  for (const side of SIDES) glint(b, facing(side, 1.5, 0.4), [0, 0], [0.34, 0.08], 'cyan');
  mark(b, south(0, 2.2, 0.374), 'directorate', { size: 0.36, weight: 0.08, lift: LIFT }, of('graphite'));
  script(b, south(0, 2.62, 0.36), `U${(variant % 8) + 1}`, { size: 0.24, weight: 0.05, lift: LIFT }, of('graphite'));
  cuboid(b, [0.96, 0.26, 0.86], [0.5, 0.72, 0.4], 0.03, SOFT);
  glint(b, south(0.96, 0.7, 1.06), [0, 0], [0.3, 0.16], 'dimCyan');
  pipe(b, [[0.96, 0.5, 0.66], [0.96, 0.34, 0.3], [0.4, 0.34, 0.2]], { radius: 0.05, sides: 4, paint: of('rubber') });
  moving([0, 3.7, 0], both(sway('y', 0.16, 0.13), sway('x', 0.04, 0.19)), (part) => {
    barrel(part, [0, -0.02, 0], [0, 0.26, 0], [[0, 0.44, of('graphite')], [1, 0.4, of('graphiteLight')]], { sides: 10, end: of('graphiteLight') });
    for (const x of [-0.36, 0.36]) slab(part, [x - 0.07, 0.2, -0.24], [x + 0.07, 1.02, 0.24], 0.02, slabLook(AMBER));
    part.at({ y: 0.86, pitch: -DISH_TILT }, () => {
      cuboid(part, [0, -0.2, 0], [0.6, 0.44, 0.6], 0.05, DARK);
      const bowl = [0.3, 1, 1.7, 2.2, 2.5].map((r) => [r, 0.3 + r * r * 0.125] as const);
      const spoke = (side: number, [r, y]: readonly [number, number], out = 0): Point => [Math.cos((side / 16) * Math.PI * 2) * (r + out), y - out, Math.sin((side / 16) * Math.PI * 2) * (r + out)];
      for (let side = 0; side < 16; side++) for (let ring = 0; ring < bowl.length - 1; ring++) {
        const [inner, outer] = [bowl[ring]!, bowl[ring + 1]!];
        const angle = ((side + 0.5) / 16) * Math.PI * 2;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        part.facet([spoke(side, inner), spoke(side + 1, inner), spoke(side + 1, outer), spoke(side, outer)], [-c * 0.5, 1, -s * 0.5], { ...of(ring === 2 ? 'enamel' : (side + ring) % 4 === 0 ? 'enamelDeep' : 'enamelLight'), flat: true });
        part.facet([spoke(side, inner, 0.05), spoke(side + 1, inner, 0.05), spoke(side + 1, outer, 0.05), spoke(side, outer, 0.05)], [c * 0.5, -1, s * 0.5], { ...of(side % 2 ? 'steel' : 'graphiteLight'), flat: true });
      }
      for (let side = 0; side < 16; side++) part.facet([spoke(side, bowl[4]!), spoke(side + 1, bowl[4]!), spoke(side + 1, bowl[4]!, 0.05), spoke(side, bowl[4]!, 0.05)], [Math.cos(((side + 0.5) / 16) * Math.PI * 2), 0.6, Math.sin(((side + 0.5) / 16) * Math.PI * 2)], { ...of('hazard'), flat: true });
      disc(part, floor(0, 0.32, 0), 0.34, 10, of('graphite'), 0);
      for (let strut = 0; strut < 3; strut++) {
        const angle = (strut / 3) * Math.PI * 2 + 0.5;
        pipe(part, [[Math.cos(angle) * 2.0, 0.8, Math.sin(angle) * 2.0], [Math.cos(angle) * 0.1, 2.16, Math.sin(angle) * 0.1]], { radius: 0.035, sides: 3, paint: of('steelLight') });
      }
      barrel(part, [0, 1.9, 0], [0, 2.4, 0], [[0, 0.2, of('graphite')], [0.4, 0.12, of('graphiteLight')], [1, 0.1, of('hazard')]], { sides: 8, start: lit('cyan'), end: of('graphite') });
    });
  });
  moving([1.2, 0.98, 0.86], blink(1.4), (part) => beacon(part, [-0.24, 0, 0], 'red', 0.05));
});

const uplinkCable = prop((b, moving) => {
  const height = (x: number): number => 3.375 - 1.125 * (1 - (x / 6.5) ** 2);
  for (const [z, lift] of [[-0.11, 0], [0.11, 0.12]] as const) pipe(b, Array.from({ length: 15 }, (_, step): Point => {
    const x = -6.5 + (step / 14) * 13;
    return [x, height(x) + lift, z];
  }), { radius: 0.03, sides: 3, paint: of('rubber') });
  for (const [index, x] of [-3.25, 0, 3.25].entries()) {
    slab(b, [x - 0.06, height(x) - 0.12, -0.15], [x + 0.06, height(x) + 0.16, 0.15], 0, slabLook(DARK));
    moving([x, height(x) - 0.12, 0], blink(1.6, -index * 1.4, -0.2), (part) => hull(part, [ringAt(0, -0.16, 0, 0.05), ringAt(0, -0.05, 0, 0.1), ringAt(0, 0, 0, 0.08)], () => lit('amber'), [lit('amber'), null]));
  }
});

const placeholder = prop((b, moving) => {
  slab(b, [-0.4, 0, -0.4], [0.4, 0.12, 0.4], 0.02, slabLook(DARK));
  hoop(b, floor(0, 0.12, 0), [0.24, 0.3], LIFT, 10, { face: lit('cyan') });
  moving([0, 0.56, 0], both(spin(0.6), drift('y', 0.04, 1.4)), (part) => {
    const glass = pane('tint', 0.4);
    slab(part, [-0.24, -0.24, -0.24], [0.24, 0.24, 0.24], 0, { front: glass, back: glass, side: glass, top: glass, bottom: glass });
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) slab(part, [x * 0.24 - 0.015, -0.25, z * 0.24 - 0.015], [x * 0.24 + 0.015, 0.25, z * 0.24 + 0.015], 0, lit('cyan'));
    for (const y of [-0.24, 0.24]) for (const z of [-0.24, 0.24]) {
      slab(part, [-0.24, y - 0.015, z - 0.015], [0.24, y + 0.015, z + 0.015], 0, lit('cyan'));
      slab(part, [z - 0.015, y - 0.015, -0.24], [z + 0.015, y + 0.015, 0.24], 0, lit('cyan'));
    }
  });
});

export const SPANS = {
  bridgeSpan, bridgeEndLeft: bridgeEnd(1), bridgeEndRight: bridgeEnd(-1), catwalkSpan, catwalkEnd, bufferStopLeft: bufferStop(1), bufferStopRight: bufferStop(-1), trackEndBoard,
  maglevPylon, maglevSpan, maglevSpanEnd, siphonTrestle, siphonPipe, ribFoot, ribArch, ringFoot, ringArch, uplinkDish, uplinkCable, placeholder,
} as const satisfies Partial<Readonly<Record<WorldObjectModel, PropDesign>>>;
