import {
  hearts,
  lessons,
  newFlier,
  perches,
  rank,
  type Flier,
  type FlightAction,
  type Perch,
} from '@containment/shared';
import type { GameConnection } from '../net/gameConnection.ts';
import { h, type Screen } from '../ui/dom.ts';
import { dyes, paint } from './landscape.ts';
import './style.css';

const button = (text: string, onclick: () => void, className = '') =>
  h('button', { type: 'button', className, onclick }, text);
const label = (text: string) => h('div', { className: 'kf-label' }, text);

export function flightScreen(connection: GameConnection, enterSpan: () => void, direct: boolean): Screen {
  const canvas = h('canvas', { ariaHidden: 'true' });
  const stage = h('div', { className: 'kf-stage' }, canvas);
  const panel = h('div', { className: 'kf-panel' });
  const header = h('div', { className: 'kf-header' });
  const element = h('section', { className: 'kf' }, header, stage, panel);
  let p = newFlier('', 0);
  let hero = p.x;
  let left = 0;
  let playing = false;
  let pack = false;
  let colour = 0;
  let frame = 0;
  let last = 0;
  const send = (action: FlightAction, x?: number) => connection.send({ type: 'kite.act', action, x });
  let active = false;
  const open = () => {
    active = true;
    connection.send({ type: 'kite.open' });
  };
  const spots = (Object.keys(perches) as Perch[]).map((key) => {
    const [x, name] = perches[key];
    const target = button(name, () => send(key), 'kf-spot');
    return { key, x, target };
  });

  function choose() {
    active = false;
    playing = false;
    pack = false;
    stage.replaceChildren(canvas);
    header.replaceChildren(
      label('Choose a world'),
      button('Sign out', () => connection.send({ type: 'auth.logout' })),
    );
    panel.replaceChildren(
      label('New world   /   Solo prototype'),
      h('h1', {}, 'Kitefall'),
      h('p', {}, 'Three islands drift above an endless sea of clouds. Wake the great ray before your village sinks.'),
      button('Enter Kitefall  →', open, 'kf-main'),
      button('The Span  ·  Original world  →', enterSpan),
      h('small', {}, 'Separate characters and saves. You can switch worlds at any time.'),
    );
  }
  function create() {
    const name = h('input', {
      placeholder: 'Name',
      ariaLabel: 'Traveller name',
      pattern: '[A-Za-z]{2,16}',
      maxLength: 16,
      required: true,
      autocomplete: 'off',
    });
    const colours = dyes.map((dye, i) => {
      const swatch = button(
        '',
        () => {
          colour = i;
          colours.forEach((b, j) => (b.ariaPressed = String(i === j)));
        },
        'kf-dye',
      );
      swatch.style.background = dye;
      swatch.ariaLabel = ['Poppy', 'Jade', 'Iris', 'Honey'][i]!;
      swatch.ariaPressed = String(i === colour);
      return swatch;
    });
    header.replaceChildren(label('Kitefall'), button('Worlds', choose));
    panel.replaceChildren(
      label('One traveller per account'),
      h('h1', {}, 'New traveller'),
      h(
        'form',
        {
          onsubmit: (event: SubmitEvent) => {
            event.preventDefault();
            connection.send({ type: 'kite.open', name: name.value, colour });
          },
        },
        name,
        h('small', {}, '2–16 letters, A–Z. Your name and cloak are permanent.'),
        h(
          'div',
          { className: 'kf-row' },
          ...colours,
          h('button', { type: 'submit', className: 'kf-main' }, 'Set out  →'),
        ),
      ),
    );
  }
  function play() {
    const lesson = lessons[p.step];
    const goal = lesson?.[0] === 'guard' && !p.flash ? 'guardian' : lesson?.[0];
    const region = p.x < 515 ? 'Nest End' : p.x < 1200 ? 'Amber Reach' : 'Stormspire';
    header.replaceChildren(
      button('Worlds', choose),
      h('div', {}, label(region), h('strong', {}, '♥ ' + p.hp + '/' + hearts(p) + '   ·   Lv ' + rank(p))),
      button(pack ? 'Close' : 'Pack', () => {
        pack = !pack;
        play();
      }),
    );
    for (const { key, target } of spots) target.classList.toggle('goal', key === goal);
    if (pack) {
      panel.replaceChildren(
        label(p.name + '  /  Level ' + rank(p) + '  /  ' + p.xp + ' XP'),
        h(
          'p',
          {},
          p.fibre + ' fibre   ·   ' + p.glass + ' glass   ·   ' + p.silk + ' silk   ·   ' + p.shells + ' shells',
        ),
        h('p', {}, p.note),
        h(
          'div',
          { className: 'kf-row' },
          p.wing === 1
            ? button(
                'Equip glasswing',
                () => {
                  pack = false;
                  send('wear');
                },
                'kf-main',
              )
            : h('strong', {}, p.wing ? 'Glasswing fitted' : 'No wing'),
          p.pears
            ? button(
                'Eat pear ×' + p.pears,
                () => {
                  pack = false;
                  send('eat');
                },
                'kf-main',
              )
            : h('span', {}, 'No pears'),
        ),
      );
      return;
    }
    const action = goal && goal in perches ? (goal as Perch) : null;
    const next = action ? perches[action] : null;
    const heading = next ? (next[0] < p.x ? '← ' : next[0] > p.x ? '→ ' : '') + next[1] : 'Open pack';
    const hint = p.flash ? 'Guard' : p.enemy ? 'Strike' : heading;
    panel.replaceChildren(
      h(
        'div',
        { className: 'kf-row' },
        h(
          'div',
          {},
          label(
            lesson ? 'Wake the sky   /   ' + (p.step + 1) + ' of ' + lessons.length : 'Wake the sky   /   Complete',
          ),
          h('h2', {}, lesson?.[1] ?? 'The migration begins'),
        ),
        (lesson || p.enemy > 0) &&
          button(
            hint,
            () => {
              if (p.flash) send('guard');
              else if (p.enemy) send(p.x === perches.moth[0] ? 'moth' : 'guardian');
              else if (action) send(action);
              else {
                pack = true;
                play();
              }
            },
            'kf-main',
          ),
      ),
      h(
        'p',
        {},
        lesson?.[2] ??
          'You’ve reached the end of this prototype. Keep exploring, gathering and hunting across all three islands.',
      ),
      h('p', { className: 'kf-note', role: 'status' }, (p.enemy ? 'Foe ♥ ' + p.enemy + '  ·  ' : '') + p.note),
    );
  }
  const off = connection.on('kite.state', ({ flier }) => {
    if (!active) return;
    if (!flier) return create();
    p = flier;
    if (!playing) {
      playing = true;
      hero = p.x;
      stage.replaceChildren(canvas, ...spots.map((s) => s.target));
    }
    play();
  });
  canvas.onclick = (e) => {
    if (!playing) return;
    const dest = roundToWorld(e.offsetX);
    const spot = spots.find((s) => Math.abs(s.x - dest) < 29);
    if (spot) send(spot.key);
    else send('walk', Math.max(0, Math.min(1800, dest)));
  };
  function roundToWorld(offset: number) {
    return Math.round(left + (offset * canvas.width) / canvas.clientWidth);
  }
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    if (now - last < 32 || !stage.clientHeight || !stage.clientWidth) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const scale = Math.max(0.6, Math.min(stage.clientHeight / 235, stage.clientWidth / 350, 2.8));
    const w = Math.round(stage.clientWidth / scale);
    const h = Math.round(stage.clientHeight / scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ground = Math.round(h * 0.76);
    const targetX = spots.some((s) => s.x === p.x) ? p.x - 45 : p.x;
    const speed = Math.max(220, Math.abs(targetX - hero) * 5) * dt;
    hero += Math.sign(targetX - hero) * Math.min(speed, Math.abs(targetX - hero));
    left = playing ? Math.round(Math.min(1800 - w + 40, Math.max(-36, hero - w * 0.5 + 20))) : -25;
    paint(canvas.getContext('2d')!, left, ground, p, hero, now / 1000, targetX);
    if (playing)
      for (const { target, x } of spots) {
        target.hidden = x - left < 40 || x - left > w - 40;
        target.style.left = ((x - left) / w) * 100 + '%';
        target.style.top = ((ground + 6) / h) * 100 + '%';
      }
  }
  choose();
  if (direct) open();
  frame = requestAnimationFrame(draw);
  return {
    element,
    unmount() {
      off();
      cancelAnimationFrame(frame);
    },
  };
}
