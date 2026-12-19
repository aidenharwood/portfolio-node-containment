import { perches, type Flier } from '@containment/shared';

export const dyes = ['#ff5445', '#1ac6ae', '#b775fa', '#ffb630'];
const ink = '#25223f',
  wood = '#764454',
  cream = '#fff2be',
  gold = '#ffc14d',
  red = '#d33d46';
const noise = (i: number) => Math.abs(Math.sin(i * 137.1) * 43758.54) % 1;
const { sin, cos, round } = Math;

// Low-resolution stage. HTML interaction targets share its camera and baseline.
export function paint(
  c: CanvasRenderingContext2D,
  left: number,
  ground: number,
  player: Flier,
  x: number,
  t: number,
  targetX: number,
) {
  const { width: w, height: h } = c.canvas;
  function box(col: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = col;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function poly(col: string, ...points: number[]) {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(round(points[i]!), round(points[i + 1]!));
    c.closePath();
    c.fill();
  }
  function oval(col: string, x: number, y: number, a: number, b: number) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(round(x), round(y), a, b, 0, 0, 7);
    c.fill();
  }
  const storm = Math.min(1, Math.max(0, (x - 1050) / 320)) * (player.step < 12 ? 1 : 0);
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#358bae');
  sky.addColorStop(0.34, '#86d7da');
  sky.addColorStop(0.62, '#ffe1a1');
  sky.addColorStop(1, '#ed8282');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const sun = w * 0.73 - left * 0.035;
  oval('#fff8c639', sun, h * 0.31, 50, 50);
  oval('#fff8c66a', sun, h * 0.31, 38, 38);
  oval('#fffbce', sun, h * 0.31, 31, 31);
  for (let i = 0; i < 36; i++) {
    const u = ((noise(i) * 1900 + t * (2 + (i % 5)) - left * 0.09 + 1900) % 1100) - 140;
    const v = h * (0.12 + 0.86 * noise(i + 31));
    const a = 13 + noise(i + 2) * 45;
    for (let k = 0; k < 4; k++)
      oval('#fff7da8a', u + k * a * 0.48, v - 4 * noise(k + i), a * 0.47, 2 + a * 0.13 * noise(k + i));
    box('#fff7da9f', u - 24, v + 4, a * 2, 2);
  }
  for (let i = -2; i < 13; i++) {
    const u = i * 134 - left * 0.28;
    const v = ground - 26 - noise(i + 4) * 43;
    const col = i % 2 ? '#8495ac' : '#acadb9';
    poly(col, u - 64, v, u + 59, v, u + 23, v + 29, u + 4, v + 84, u - 27, v + 33);
    for (let j = 0; j < 13; j++) {
      const size = noise(10 * i + j) * 27;
      box(col, u + j * 7 - 44, v - size, 9, size + 4);
      if (j % 4 === 0) box(col, u + j * 7 - 41, v - size - 14, 2, 18);
    }
    box('#ffeac544', u - 60, v, 113, 4);
  }
  // A ray undulates behind the islands, with gold ocelli and trailing feelers.
  function ray(u: number, v: number, size: number, phase: number) {
    c.save();
    c.translate(u, v);
    c.scale(size, size);
    const flap = 22 * sin(phase);
    poly('#366083', -35, 0, -115, 8, -148, 19, -113, 5, -35, -5);
    poly('#386584', -38, 0, -81, -49 - flap, 6, -20, 51, 0);
    poly('#214565', -65, 0, 0, -16, 53, -5, 67, -9, 55, 3, 25, 12, -5, 14);
    poly('#fff1b2', -30, 8, 24, 9, 55, 2, 35, 12, 4, 16);
    poly('#275574', -48, 1, 26, -5, -27, 28, -92, 39 + flap);
    poly('#438799', -48, 1, 20, -4, -32, 21, -85, 35 + flap);
    for (let i = 0; i < 6; i++) oval('#ffd77a', 11 - i * 11, 1 + i * 3 + flap * i * 0.035, 3 - i * 0.32, 1.5);
    oval(gold, 41, -1, 4, 3);
    oval(ink, 42, -1, 2, 2);
    c.restore();
  }
  ray(w * 0.44 + sin(t * 0.17) * w * 0.12, ground * 0.35 + sin(t) * 5, Math.min(1, ground / 210), t * 1.3);
  if (player.step >= 13)
    for (let i = 0; i < 7; i++) ray(w * noise(i + 3), ground * (0.2 + noise(i) * 0.35), 0.22, t + i);
  box('rgba(42,28,84,' + storm * 0.62 + ')', 0, 0, w, h);

  c.save();
  c.translate(-round(left), ground);
  function bridge(a: number, b: number) {
    for (let i = a; i < b; i += 8) {
      box(wood, i, -3, 7, 9);
      box('#f8ab62', i, -4, 7, 3);
      box('#654154', i, -21, 8, 2);
      if ((i - a) % 40 === 0) {
        box(ink, i, -26, 4, 36);
        box(gold, i, -22, 4, 4);
        poly(i % 3 ? red : gold, i + 4, -19, i + 14, -19, i + 9, -9);
      }
    }
  }
  bridge(420, 600);
  if (player.step >= 7) bridge(1110, 1290);
  function tree(u: number, y: number, scale: number) {
    c.save();
    c.translate(u, y);
    c.scale(scale, scale);
    poly(wood, -7, 0, 0, -33, -18, -51, 3, -41, 11, -70, 8, -20, 6, 0);
    for (let j = 0; j < 15; j++) {
      const a = sin(j * 13) * 30,
        b = -44 - noise(j) * 33;
      oval('#2b535c', a, b, 19, 15);
      oval('#388376', a, b - 4, 18, 13);
      oval('#83b950', a - 3, b - 10, 14, 8);
      box('#ffe17d', a, b - 15, 6, 2);
    }
    box(wood, -25, -39, 1, 18);
    box(red, -29, -27, 9, 12);
    box(gold, -28, -25, 7, 6);
    c.restore();
  }
  for (const [a, b] of [
    [0, 440],
    [580, 1130],
    [1270, 1800],
  ] as const) {
    if (b < left || a > left + w) continue;
    for (let u = a + 16; u < b - 16; u += 15) {
      const z = noise(u) * 50;
      box('#275766', u, -z, 16, z + 6);
      oval('#54967a', u + 7, -z, 10, 9);
    }
    if (a === 0) {
      for (let u = a + 30; u < b; u += 123) tree(u, 0, 0.6 + noise(u) * 0.8);
      // Cloth sails turn again when the migration resumes.
      c.save();
      c.translate(310, -84);
      poly('#a45648', -18, 80, -10, 0, 10, 0, 18, 80);
      box(wood, -11, 24, 22, 5);
      box(cream, -4, 37, 8, 14);
      c.rotate(player.step >= 13 ? t : 0.49);
      for (let j = 0; j < 4; j++) {
        c.rotate(Math.PI / 2);
        box(wood, -2, -48, 4, 49);
        box('#ffedbe', 2, -48, 12, 36);
        box(red, 2, -45, 12, 4);
        box('#df9a65', 2, -22, 12, 2);
      }
      oval(ink, 0, 0, 8, 8);
      oval(gold, 0, 0, 5, 5);
      c.restore();
    } else if (a === 580) {
      for (let i = 0; i < 46; i++) {
        const u = a + 12 + i * 11,
          v = -25 - noise(i) * 51;
        box('#a15e45', u, v, 3, -v);
        poly('#da8042', u, v + 13, u - 10, v - 12, u - 4, v - 23, u + 8, v - 14);
        poly('#ffca5e', u, v + 10, u - 6, v - 10, u - 4, v - 26, u + 3, v - 11);
        box('#fff498', u - 6, v - 18, 5, 7);
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const u = a + i * 89 + 43,
          v = -80 - noise(i) * 50;
        poly('#454571', u - 30, 0, u - 10, v + 14, u, v, u + 18, v + 44, u + 24, 0);
        poly('#79649c', u - 30, 0, u - 10, v + 14, u, v, u - 9, -12);
        poly('#ccbeeb', u - 11, v + 20, u, v, u + 10, v + 26, u - 1, v + 15);
      }
      for (const u of [1460, 1580]) {
        box(ink, u - 10, -105, 20, 100);
        box('#ae3e4b', u - 6, -99, 12, 79);
        box(gold, u - 7, -35, 14, 4);
      }
      box(red, 1435, -88, 170, 8);
      box(ink, 1423, -111, 194, 15);
      box(gold, 1423, -108, 194, 4);
      for (let i = 0; i < 7; i++) {
        const u = 1475 + i * 15;
        box(wood, u, -81, 2, 11);
        box(cream, u - 2, -70, 6, 12);
        box(red, u - 2, -64, 6, 2);
      }
    }
    for (let u = a; u < b; u += 12) {
      const depth = 23 + noise(u) * 39 + Math.min(u - a, b - u) * 0.6;
      box(ink, u, 0, 13, depth);
      box('#403352', u, 7, 10, depth * 0.7);
      box('#624259', u, 3, 8, depth * 0.46);
      box('#ac5b50', u, 4, 11, noise(u) * 18);
      box('#28615b', u, -9, 13, 17 + noise(u + 1) * 17);
      box('#7eaf46', u, -13, 13, 16 + noise(u) * 8);
      box('#e4c568', u, -9, 13, 9);
      box('#ffe08b', u, -8, 9, 3);
      for (let j = 0; j < 4; j++) {
        const v = u + j * 3;
        box('#5e9b4a', v, -12 - noise(v) * 7, 2, 7);
        if (noise(v) > 0.6) box(v % 2 ? cream : gold, v, -17 - noise(v) * 5, 3, 3);
      }
      if (u % 5 === 0) {
        box('#225457', u, 7, 2, depth * 0.7);
        for (let k = 10; k < depth * 0.7; k += 7) box('#439478', u + (k % 2 ? -2 : 0), k, 4, 4);
      }
    }
  }
  function stall(u: number, tall: boolean) {
    const roof = tall ? -67 : -39;
    box(ink, u - 31, roof, 62, -roof - 6);
    box('#ffce82', u - 28, roof, 56, -roof - 9);
    for (let j = -26; j <= 26; j += 13) box(wood, u + j, roof, 4, -roof - 6);
    box(wood, u - 30, -36, 60, 4);
    box(ink, u - 12, -32, 24, 26);
    for (let j = 0; j < (tall ? 2 : 1); j++) {
      const y = roof + j * 31;
      poly(ink, u - 43, y + 6, u - 27, y - 15, u + 23, y - 15, u + 43, y + 6);
      poly(red, u - 43, y + 1, u - 27, y - 19, u + 24, y - 19, u + 43, y + 1);
      for (let k = -25; k <= 25; k += 6) box('#ff784d', u + k, y - 18, 3, 18);
      box(gold, u - 42, y, 84, 2);
      for (const dx of [-34, 34]) {
        box(ink, u + dx - 4, y + 4, 9, 16);
        box(red, u + dx - 5, y + 6, 11, 11);
        box(gold, u + dx - 4, y + 9, 9, 5);
      }
    }
    box(ink, u - 2, roof - 42, 3, 27);
    poly(red, u, roof - 42, u + 29, roof - 37 + sin(t * 3) * 3, u, roof - 31);
  }
  stall(95, true);
  stall(1360, false);
  for (let u = 348; u <= 392; u += 44) box(wood, u, -48, 5, 43);
  for (let u = 353; u < 392; u += 4) box(u % 3 ? cream : red, u, -43, 3, 26);
  box(ink, 345, -49, 55, 6);
  box(gold, 345, -48, 55, 2);
  for (let i = 0; i < 15; i++) {
    const u = 635 + i * 3,
      y = -31 + sin(i * 8) * 9;
    box('#986144', u, y, 2, -y - 5);
    oval(gold, u + sin(t * 3 + i) * 2, y, 3, 9);
    oval(cream, u - 1, y - 3, 2, 5);
  }
  for (let i = -1; i <= 1; i++) {
    const u = 810 + i * 14,
      y = -51 + Math.abs(i) * 18;
    poly('#136394', u - 10, -6, u - 9, y + 14, u, y, u + 10, y + 11, u + 9, -6);
    poly('#60efef', u - 9, y + 14, u, y, u + 1, -6, u - 9, -6);
    poly(cream, u - 9, y + 14, u, y, u + 6, y + 8);
  }
  oval(wood, 1085, -23, 22, 22);
  oval(gold, 1085, -23, 17, 17);
  oval(wood, 1085, -23, 13, 13);
  box(ink, 1082, -22, 6, 18);
  box(cream, 1081, -27, 8, 8);
  box(ink, 1664, -22, 33, 17);
  poly(gold, 1650, -21, 1682, -32, 1702, -65, 1723, -44, 1687, -19);
  poly(wood, 1699, -63, 1712, -69, 1725, -46, 1718, -42);
  function beast(u: number, boss: boolean) {
    const y = -31 + 4 * sin(t * 3);
    c.save();
    c.translate(u, y);
    if (boss) c.scale(1.5, 1.5);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      c.rotate(0.32 * sin(t * 7));
      poly(ink, 0, 0, 30, -19, 24, 6, 9, 14);
      poly(boss ? '#a587e5' : '#e99361', 2, 0, 26, -14, 19, 6, 10, 9);
      oval(cream, 16, 0, 4, 4);
      c.restore();
    }
    oval(player.flash && boss ? cream : ink, 0, 0, 10, 15);
    box(red, -6, -3, 12, 4);
    box(gold, -2, -4, 4, 6);
    c.restore();
  }
  beast(965, false);
  if (player.step < 12) beast(1520, true);
  function person(u: number, col: string, hero = false) {
    const walking = hero && Math.abs(targetX - x) > 1;
    const pace = walking ? sin(t * 20) : 0;
    oval('#40223d77', u, -3, 13, 3);
    c.save();
    c.translate(round(u), -3 - round(Math.abs(pace) * 2));
    if (hero && targetX < x) c.scale(-1, 1);
    if (hero && player.wing === 2) {
      poly(ink, -5, -11, -32, -38, -13, -32, 0, -18);
      poly('#64ffec', -7, -16, -28, -35, -14, -30);
    }
    box(ink, -6 - pace * 3, -9, 5, 9);
    box(ink, 2 + pace * 3, -9, 5, 9);
    box(ink, -9, -21, 18, 15);
    box(col, -8, -20, 16, 11);
    box(cream, 1, -17, 3, 8);
    poly(col, -4, -20, -28, -17 + sin(t * 4) * 3, -11, -13);
    box(ink, -10, -34, 20, 16);
    box('#ffbd84', -5, -29, 14, 9);
    box(ink, 0, -27, 2, 4);
    box(ink, 6, -27, 2, 4);
    box(ink, -14, -34, 28, 5);
    box(col, -12, -35, 25, 4);
    box(col, -8, -40, 16, 7);
    box(gold, -4, -42, 8, 4);
    box(cream, -6, -36, 14, 2);
    c.restore();
  }
  person(perches.sora[0], '#28658c');
  person(1375, '#72ad42');
  person(x, dyes[player.colour]!, true);
  c.restore();
}
