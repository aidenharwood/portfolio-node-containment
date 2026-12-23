import type { BuildingSign } from '@containment/shared';

export interface SignLamp {
  readonly x: number;
  readonly y: number;
  readonly out: number;
  readonly colour: number;
  readonly reach: number;
  readonly strength: number;
}

export interface SignFacts {
  readonly storeys: readonly number[];
  readonly lamps: readonly SignLamp[];
}

const [WHITE, WARM, AMBER, CYAN, PINK, GREEN, VIOLET, RED] = [0xffe9cf, 0xffcf8a, 0xffae2e, 0x35d6ff, 0xff288f, 0x38f59a, 0xa45bff, 0xff3a3a] as const;

const lamp = (x: number, y: number, out: number, colour: number, reach = 7, strength = 1.1): SignLamp => ({ x, y, out, colour, reach, strength });

export const SIGN_FACTS: Readonly<Record<BuildingSign, SignFacts>> = {
  'tram-west': { storeys: [0], lamps: [lamp(-2.3, 4.6, 2, AMBER), lamp(3, 4.4, 2, CYAN, 6)] },
  'tram-central': { storeys: [0], lamps: [lamp(1.5, 4.6, 2, AMBER), lamp(-1.8, 4.4, 2, CYAN, 6)] },
  'tram-east': { storeys: [0], lamps: [lamp(4.8, 4.6, 2, AMBER), lamp(-0.6, 4.4, 2, CYAN, 6)] },
  'house-key': { storeys: [1, 2], lamps: [lamp(3.8, 4.8, 3.4, WHITE), lamp(-1.5, 7, 4, WHITE, 8, 0.8)] },
  'light-bulb': { storeys: [3], lamps: [lamp(0, 13.2, 1.6, AMBER, 11, 1.8)] },
  'pawn-balls': { storeys: [1, 2], lamps: [lamp(-0.4, 5, 3.6, WARM), lamp(3, 6, 2.6, AMBER, 6)] },
  'pillow': { storeys: [1], lamps: [lamp(-1, 5, 3.4, WHITE, 7, 1.2), lamp(2.8, 6.4, 2, VIOLET)] },
  'shut-eye': { storeys: [1], lamps: [lamp(-2, 4.6, 2.2, VIOLET)] },
  'smoked-eels': { storeys: [1], lamps: [lamp(2, 3.6, 2.8, AMBER, 7, 1.3), lamp(2, 6, 3, WHITE, 6, 0.8)] },
  'spanner': { storeys: [1], lamps: [lamp(-0.4, 5, 3.4, WHITE), lamp(1.8, 6.8, 1.6, AMBER, 6)] },
  'cat': { storeys: [2], lamps: [lamp(1.5, 8.4, 1.6, PINK)] },
  'toll-coin': { storeys: [1], lamps: [lamp(-0.8, 8, 1, WARM, 6, 1.2), lamp(-0.8, 8, -4.2, WARM, 6, 1.2)] },
  'test-card': { storeys: [1], lamps: [lamp(0, 9, -1.6, CYAN, 6, 0.9), lamp(0, 9, -6.4, PINK, 6, 0.9)] },
  'rubber-stamp': { storeys: [1], lamps: [lamp(5.6, 5, 3.4, WHITE, 6, 1.1), lamp(5.8, 2.6, 1.6, RED, 5), lamp(-5.6, 4.6, 2.4, WHITE, 4.5, 0.8)] },
  'tool-row': { storeys: [1], lamps: [lamp(-4.8, 7, 1.8, AMBER, 6), lamp(-1.6, 7, 1.8, CYAN, 6), lamp(1.6, 7, 1.8, GREEN, 6), lamp(4.8, 7, 1.8, PINK, 6)] },
  'work-order': { storeys: [1], lamps: [lamp(0, 5.4, 3, WHITE, 7, 1.1), lamp(-0.8, 5.2, 1.6, GREEN, 4.5, 0.7)] },
  'padlock': { storeys: [1], lamps: [lamp(0, 8, 1.6, WHITE, 7, 1.1), lamp(0, 7.6, 0.6, AMBER, 5, 0.8)] },
  'market-line': { storeys: [1], lamps: [lamp(2.6, 8.6, 1.8, GREEN), lamp(-2.8, 7.2, 1.8, CYAN, 6, 0.8)] },
  'stitched-coat': { storeys: [1], lamps: [lamp(3, 5.6, 3.4, WHITE, 6.5, 0.9), lamp(-0.4, 7.2, 2, PINK, 7), lamp(-3, 7.6, 1, WHITE, 5.5, 0.9)] },
  'place-setting': { storeys: [1], lamps: [lamp(9.9, 5.8, -4.9, WHITE, 7, 0.9), lamp(-0.5, 4.4, 2, AMBER, 6)] },
  'doorbells': { storeys: [2], lamps: [lamp(-5.6, 8.4, 3.2, WARM, 6.5), lamp(-5.6, 4.8, 3, WARM, 5.5, 0.9)] },
  'signal': { storeys: [3, 4], lamps: [lamp(2.1, 13, 2.2, CYAN, 7), lamp(2.1, 6.5, 2.2, AMBER, 6, 0.9)] },
  'steel-hand': { storeys: [1], lamps: [lamp(0.5, 8.4, 2.4, WHITE, 7, 0.9), lamp(0.5, 7.6, 1.2, CYAN, 5, 0.8)] },
  'moon-bottle': { storeys: [1, 2], lamps: [lamp(-2.5, 8.6, 2, AMBER), lamp(4.4, 5, 2.4, PINK, 6)] },
  'heartbeat': { storeys: [1, 2], lamps: [lamp(-1.2, 5.6, 2.2, GREEN, 7, 0.7), lamp(3.6, 8.6, 2.8, GREEN, 6, 0.8)] },
  'paper-plane': { storeys: [1, 2], lamps: [lamp(1.8, 7.8, 2.4, CYAN, 6), lamp(-1.6, 4.6, 2.2, AMBER, 6, 0.8)] },
  'noodle-bowl': { storeys: [1], lamps: [lamp(0.4, 6.4, 3.6, WARM, 7, 1.3), lamp(0, 3.6, 4.4, AMBER, 6, 0.9)] },
  'wash-drum': { storeys: [1], lamps: [lamp(-0.3, 8.2, 2.4, WHITE, 6.5, 1), lamp(2.9, 9, 1.4, CYAN, 6)] },
  'lost-sock': { storeys: [1], lamps: [lamp(-2.4, 5, 3, WHITE, 6, 1.2)] },
  'lifebuoy': { storeys: [1], lamps: [lamp(3, 5.4, 2.8, WHITE, 6, 1.1), lamp(3.3, 3.4, 1.6, CYAN, 5, 0.8)] },
  'great-bolt': { storeys: [1], lamps: [lamp(-2, 6, 3.2, WHITE, 7, 1.2)] },
  'diving-helmet': { storeys: [1], lamps: [lamp(1.8, 5.8, 4.2, WHITE, 7, 1.2), lamp(2.2, 4.8, 3.2, CYAN, 5)] },
  'suitcase': { storeys: [1], lamps: [lamp(0, 5.8, 2.2, AMBER), lamp(0, 5.8, 1.4, CYAN, 4.5, 0.7)] },
  'valve-wheel': { storeys: [2, 3], lamps: [lamp(0, 7.8, 3.4, WHITE, 7, 1.2), lamp(0, 10.3, 2.2, WARM, 5)] },
  'capsule': { storeys: [1], lamps: [lamp(-2.2, 6, 3.4, WHITE, 6.5, 1.2), lamp(-2.5, 6.2, 2, PINK, 4.5, 0.8)] },
  'long-drink': { storeys: [1, 2], lamps: [lamp(-3.6, 5, 2.4, CYAN), lamp(4.8, 6.2, 2.6, CYAN, 6)] },
  'ice-block': { storeys: [1], lamps: [lamp(2.4, 7.6, 1, CYAN, 6.5, 1.3), lamp(-2, 5.2, 2, CYAN, 6, 0.8)] },
  'field-glasses': { storeys: [2], lamps: [lamp(0.4, 9, 2.4, RED, 6, 1), lamp(0.4, 9.8, -0.6, WHITE, 5, 1)] },
};
