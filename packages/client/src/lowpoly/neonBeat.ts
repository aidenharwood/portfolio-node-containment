export const BEAT = { steady: 0, hum: 1, faulty: 2, tired: 3, breathe: 4, blink: 5 } as const;

const [QUICK, THREE, SLOW, CHASE, FILL] = [8, 10, 14, 16, 24] as const;
const STEPS = 8;

export const BEAT_SHIFT = 2;
export const BEAT_LIMIT = 64;
export const UNLIT = 0.022;

export const swap = (frame: 0 | 1): number => QUICK + frame;
export const turn = (frame: 0 | 1 | 2): number => THREE + frame;
export const pose = (frame: 0 | 1): number => SLOW + frame;
export const chase = (place: number): number => CHASE + (((Math.round(place) % STEPS) + STEPS) % STEPS);
export const fill = (place: number): number => FILL + Math.max(0, Math.min(STEPS - 1, Math.round(place)));

export const frameOf = (beat: number): number => (beat >= QUICK && beat < THREE ? beat - QUICK : beat >= THREE && beat < SLOW ? beat - THREE : beat >= SLOW && beat < CHASE ? beat - SLOW : 0);

const fraction = (value: number): number => value - Math.floor(value);

const clock = { time: { value: 0 }, moves: { value: 1 } };

export const NEON_UNIFORMS = { neonTime: clock.time, neonMoves: clock.moves };

export function setNeonTime(time: number): void {
  clock.time.value = time;
}

export function setNeonMoves(on: boolean): void {
  clock.moves.value = on ? 1 : 0;
}

export const neonMoves = (): boolean => clock.moves.value > 0;

export const seedAt = (x: number, z: number): number => 0.02 + fraction((x * 31 + z * 17) / 97) * 0.94;

const RATE = { quick: 2.2, three: 2.6, slow: 0.55, chase: 0.55, fill: 0.2 } as const;
const FILL_SPAN = 12;
const FILL_HOLD = 11.4;

export function neonLevel(beat: number, time: number, moves: boolean): number {
  const code = Math.floor(beat);
  const seed = beat - code;
  if (code === BEAT.steady) return 1;
  if (!moves) return frameOf(code) > 0 ? UNLIT : 1;
  const failing = Math.sin(time * 0.61 + seed * 43) * Math.sin(time * 0.37 + seed * 17);
  const caught = Math.sin(time * 13 + seed * 9) + 0.6 * Math.sin(time * 7.7 + seed * 31) > 0;
  if (code === BEAT.hum) return 0.95 + 0.05 * Math.sin(time * 5.3 + seed * 40);
  if (code === BEAT.faulty) return failing > 0.5 && !caught ? 0.18 : 1;
  if (code === BEAT.tired) return failing > 0.25 && caught ? 1 : 0.2;
  if (code === BEAT.breathe) return 0.64 + 0.36 * Math.sin(time * 1.5 + seed * 6.28);
  if (code === BEAT.blink) return Math.sin(time * 3.1 + seed * 6.28) > -0.2 ? 1 : UNLIT;
  if (code < QUICK) return 1;
  const step = (rate: number, frames: number): number => Math.floor(time * rate + seed * STEPS) % frames;
  if (code < THREE) return step(RATE.quick, 2) === code - QUICK ? 1 : UNLIT;
  if (code < SLOW) return step(RATE.three, 3) === code - THREE ? 1 : UNLIT;
  if (code < CHASE) return step(RATE.slow, 2) === code - SLOW ? 1 : UNLIT;
  if (code < FILL) return Math.max(0.28, 1 - ((fraction(time * RATE.chase + seed) * STEPS - (code - CHASE) + STEPS) % STEPS) * 0.3);
  const reached = fraction(time * RATE.fill + seed) * FILL_SPAN;
  return reached >= code - FILL && reached < FILL_HOLD ? 1 : UNLIT;
}

export const neonNow = (beat: number): number => neonLevel(beat, clock.time.value, neonMoves());

const real = (value: number): string => (Number.isInteger(value) ? `${value}.0` : String(value));

export const NEON_LEVEL_GLSL = `float neonLevel( float beat, float time, float moves ) {
	float code = floor( beat );
	float seed = beat - code;
	if ( code < 0.5 ) return 1.0;
	if ( moves < 0.5 ) return code == ${real(QUICK + 1)} || code == ${real(THREE + 1)} || code == ${real(THREE + 2)} || code == ${real(SLOW + 1)} ? ${UNLIT} : 1.0;
	float failing = sin( time * 0.61 + seed * 43.0 ) * sin( time * 0.37 + seed * 17.0 );
	bool caught = sin( time * 13.0 + seed * 9.0 ) + 0.6 * sin( time * 7.7 + seed * 31.0 ) > 0.0;
	if ( code < 1.5 ) return 0.95 + 0.05 * sin( time * 5.3 + seed * 40.0 );
	if ( code < 2.5 ) return failing > 0.5 && ! caught ? 0.18 : 1.0;
	if ( code < 3.5 ) return failing > 0.25 && caught ? 1.0 : 0.2;
	if ( code < 4.5 ) return 0.64 + 0.36 * sin( time * 1.5 + seed * 6.28 );
	if ( code < 5.5 ) return sin( time * 3.1 + seed * 6.28 ) > - 0.2 ? 1.0 : ${UNLIT};
	if ( code < ${real(QUICK)} ) return 1.0;
	float start = seed * ${real(STEPS)};
	if ( code < ${real(THREE)} ) return mod( floor( time * ${RATE.quick} + start ), 2.0 ) == code - ${real(QUICK)} ? 1.0 : ${UNLIT};
	if ( code < ${real(SLOW)} ) return mod( floor( time * ${RATE.three} + start ), 3.0 ) == code - ${real(THREE)} ? 1.0 : ${UNLIT};
	if ( code < ${real(CHASE)} ) return mod( floor( time * ${RATE.slow} + start ), 2.0 ) == code - ${real(SLOW)} ? 1.0 : ${UNLIT};
	if ( code < ${real(FILL)} ) return max( 0.28, 1.0 - mod( fract( time * ${RATE.chase} + seed ) * ${real(STEPS)} - code + ${real(CHASE + STEPS)}, ${real(STEPS)} ) * 0.3 );
	float reached = fract( time * ${RATE.fill} + seed ) * ${real(FILL_SPAN)};
	return reached >= code - ${real(FILL)} && reached < ${FILL_HOLD} ? 1.0 : ${UNLIT};
}`;

export { CHASE, FILL, FILL_HOLD, FILL_SPAN, QUICK, RATE, SLOW, STEPS, THREE };
