import type { BuildingSign } from '@containment/shared';
import { BEAT, fill } from './neonBeat.ts';

export interface SignLamp {
  readonly x: number;
  readonly y: number;
  readonly out: number;
  readonly colour: number;
  readonly reach: number;
  readonly strength: number;
  readonly beat: number;
}

export interface SignFacts {
  readonly storeys: readonly number[];
  readonly lamps: readonly SignLamp[];
}

const [WHITE, WARM, AMBER, CYAN, PINK, GREEN, VIOLET, RED] = [0xffe9cf, 0xffcf8a, 0xffae2e, 0x35d6ff, 0xff288f, 0x38f59a, 0xa45bff, 0xff3a3a] as const;

const lamp = (x: number, y: number, out: number, colour: number, reach = 7, strength = 1.1, beat: number = BEAT.hum): SignLamp => ({ x, y, out, colour, reach, strength, beat });

export const SIGN_FACTS: Readonly<Record<BuildingSign, SignFacts>> = {
  'tram-west': { storeys: [0], lamps: [lamp(-2.3, 4.6, 2, AMBER, 7, 1.1, BEAT.breathe), lamp(3, 4.4, 2, CYAN, 6)] },
  'tram-central': { storeys: [0], lamps: [lamp(1.5, 4.6, 2, AMBER, 7, 1.1, BEAT.breathe), lamp(-1.8, 4.4, 2, CYAN, 6)] },
  'tram-east': { storeys: [0], lamps: [lamp(4.8, 4.6, 2, AMBER, 7, 1.1, BEAT.breathe), lamp(-0.6, 4.4, 2, CYAN, 6)] },
  'house-key': { storeys: [1], lamps: [lamp(4.6, 5.4, 2, AMBER, 6.5)] },
  'light-bulb': { storeys: [3], lamps: [lamp(0, 12.8, 1.6, AMBER, 9, 1.4)] },
  'pawn-balls': { storeys: [1, 2], lamps: [lamp(-0.6, 4.6, 2.2, AMBER, 6.5), lamp(3, 6, 2.6, AMBER, 6)] },
  'pillow': { storeys: [1, 2], lamps: [lamp(-1, 4.4, 2.2, PINK, 6.5), lamp(2.8, 6.4, 2, VIOLET, 7, 1.1, fill(2)), lamp(-4.2, 8.6, 2.4, VIOLET, 6, 0.8)] },
  'shut-eye': { storeys: [1], lamps: [lamp(-2, 4.6, 2.2, VIOLET)] },
  'smoked-eels': { storeys: [1], lamps: [lamp(1.7, 3.8, 2.2, AMBER, 6.5), lamp(1.7, 5.4, 2, CYAN, 5, 0.8)] },
  'spanner': { storeys: [1], lamps: [lamp(-0.4, 7.4, 1.8, AMBER, 6.5), lamp(1.4, 9, 1.6, CYAN, 5, 0.8)] },
  'cat': { storeys: [2], lamps: [lamp(1.5, 8.4, 1.6, PINK)] },
  'toll-coin': { storeys: [1], lamps: [lamp(-0.8, 8.2, 1.6, AMBER, 6.5), lamp(-0.8, 8.2, -1.8, AMBER, 6, 0.8)] },
  'test-card': { storeys: [1], lamps: [lamp(0, 9.4, -1.9, CYAN, 6, 0.9), lamp(0, 9.4, -5.9, PINK, 6, 0.9)] },
  'rubber-stamp': { storeys: [1], lamps: [lamp(5.9, 4.4, 2, RED, 6), lamp(-5.9, 4.4, 2, RED, 6, 1.1, BEAT.breathe)] },
  'tool-row': { storeys: [1], lamps: [lamp(-4.8, 7, 1.8, AMBER, 6), lamp(-1.6, 7, 1.8, CYAN, 6), lamp(1.6, 7, 1.8, GREEN, 6), lamp(4.8, 7, 1.8, PINK, 6)] },
  'work-order': { storeys: [1], lamps: [lamp(0, 4.8, 2.2, CYAN, 6.5, 0.9)] },
  'padlock': { storeys: [1], lamps: [lamp(0, 7.6, 1.8, AMBER, 7)] },
  'market-line': { storeys: [1], lamps: [lamp(2.6, 8.6, 1.8, GREEN, 7, 1.1, fill(5)), lamp(-2.8, 7.2, 1.8, CYAN, 6, 0.8)] },
  'stitched-coat': { storeys: [1], lamps: [lamp(-1.2, 7.4, 2, PINK, 7), lamp(2, 7.8, 1.8, WHITE, 5, 0.8)] },
  'place-setting': { storeys: [1], lamps: [lamp(8.9, 4.8, -4.9, WARM, 7, 0.9), lamp(-0.5, 4.4, 2, AMBER, 6)] },
  'doorbells': { storeys: [2], lamps: [lamp(-5.6, 8.4, 2.2, AMBER, 6.5), lamp(-5.6, 5, 2.2, AMBER, 5.5, 0.9)] },
  'signal': { storeys: [3, 4], lamps: [lamp(2.1, 13, 2.2, CYAN, 7), lamp(2.1, 6.5, 2.2, AMBER, 6, 0.9)] },
  'steel-hand': { storeys: [1], lamps: [lamp(0.5, 8.4, 1.8, CYAN, 7), lamp(0.5, 7.8, 1.2, PINK, 4.5, 0.7)] },
  'moon-bottle': { storeys: [1, 2], lamps: [lamp(-2.5, 8.6, 2, AMBER), lamp(4.4, 5, 2.4, PINK, 6)] },
  'heartbeat': { storeys: [1, 2], lamps: [lamp(-1.2, 5.6, 2.2, GREEN, 7, 0.7), lamp(3.6, 8.6, 2.8, GREEN, 6, 0.8, BEAT.breathe)] },
  'paper-plane': { storeys: [1, 2], lamps: [lamp(1.8, 7.8, 2.4, CYAN, 6), lamp(-1.6, 4.6, 2.2, AMBER, 6, 0.8)] },
  'noodle-bowl': { storeys: [1], lamps: [lamp(0, 4.2, 2.4, AMBER, 7, 1.2)] },
  'wash-drum': { storeys: [1], lamps: [lamp(-0.3, 7.8, 1.8, CYAN, 6.5), lamp(2.9, 9, 1.4, PINK, 6, 0.9)] },
  'lost-sock': { storeys: [1], lamps: [lamp(-2.4, 4.8, 2.2, PINK, 6)] },
  'lifebuoy': { storeys: [1], lamps: [lamp(3.2, 5.2, 2.2, RED, 6), lamp(3.2, 3.5, 1.6, CYAN, 5, 0.8)] },
  'great-bolt': { storeys: [1], lamps: [lamp(-2.5, 5.4, 2.2, AMBER, 6.5)] },
  'diving-helmet': { storeys: [1], lamps: [lamp(2, 5, 2.2, AMBER, 6.5), lamp(2, 5, 1.4, CYAN, 4.5, 0.7)] },
  'suitcase': { storeys: [1], lamps: [lamp(0, 5.8, 2.2, AMBER), lamp(0, 5.8, 1.4, CYAN, 4.5, 0.7)] },
  'valve-wheel': { storeys: [2, 3], lamps: [lamp(0, 7.8, 2.4, RED, 7), lamp(0, 10.3, 2.2, WARM, 5, 0.8)] },
  'capsule': { storeys: [1], lamps: [lamp(-2.1, 5, 2.2, RED, 6), lamp(-2.8, 5.4, 1.8, GREEN, 4.5, 0.7)] },
  'long-drink': { storeys: [1, 2], lamps: [lamp(-3.6, 5, 2.4, CYAN), lamp(4.8, 6.2, 2.6, CYAN, 6)] },
  'ice-block': { storeys: [1], lamps: [lamp(3, 7.8, 1.8, CYAN, 7), lamp(1.2, 7.2, 1.6, PINK, 4.5, 0.7)] },
  'field-glasses': { storeys: [2], lamps: [lamp(0.4, 8.6, 1.8, RED, 6.5)] },
};
