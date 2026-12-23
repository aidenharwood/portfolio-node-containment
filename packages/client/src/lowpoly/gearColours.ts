import { colourOf, hueOf, lightnessOf, packColour, saturationOf, shade } from './colour.ts';

export type ColourSwaps = readonly (readonly [number, number])[];

export const SLOT = {
  skin: colourOf('#c48a62'),
  skinDeep: colourOf('#a06c4a'),
  lips: colourOf('#9a5a44'),
  eye: colourOf('#241a14'),
  sclera: colourOf('#cfc8bc'),
  hair: colourOf('#4a3020'),
  hairLight: colourOf('#64452e'),
  hairDeep: colourOf('#2e1c12'),
  top: colourOf('#4a6c7c'),
  topLight: colourOf('#6a90a2'),
  topDeep: colourOf('#36525f'),
  topTrim: colourOf('#28404c'),
  under: colourOf('#8e8a80'),
  legs: colourOf('#3c424c'),
  legsLight: colourOf('#525a68'),
  legsDeep: colourOf('#2a2e36'),
  shoes: colourOf('#4c3626'),
  shoesLight: colourOf('#6e5440'),
  shoesDeep: colourOf('#36261a'),
  sole: colourOf('#1a1614'),
  belt: colourOf('#241a12'),
  buckle: colourOf('#8c8f94'),
} as const;

export const GEAR_COLOUR = {
  edge: colourOf('#c4d0dc'),
  light: colourOf('#9fb0c2'),
  main: colourOf('#8496aa'),
  deep: colourOf('#66778a'),
  dark: colourOf('#4b596a'),
  clothLight: colourOf('#505c6e'),
  cloth: colourOf('#38424f'),
  clothDeep: colourOf('#262d37'),
  glow: colourOf('#ff9c34'),
  glowLight: colourOf('#ffc88a'),
  glowDeep: colourOf('#b85f10'),
} as const;

export const FIXED_COLOUR = {
  rubber: colourOf('#1d1f23'),
  steel: colourOf('#5c646c'),
  steelLight: colourOf('#868e96'),
  strap: colourOf('#3e3428'),
  graphite: colourOf('#2b3036'),
  graphiteLight: colourOf('#414951'),
  graphiteDeep: colourOf('#16191d'),
  glass: colourOf('#0b1016'),
  sheen: colourOf('#33475a'),
  ink: colourOf('#dfe4e6'),
  hazard: colourOf('#e08a12'),
  copper: colourOf('#b06a3c'),
  coat: colourOf('#aab3b8'),
  coatLight: colourOf('#c6cdd0'),
  coatDeep: colourOf('#7b858c'),
  signal: colourOf('#ff2d3c'),
  gold: colourOf('#c2923a'),
  goldLight: colourOf('#e8c46a'),
  bone: colourOf('#d6cbb0'),
  boneDeep: colourOf('#9c8f74'),
  rust: colourOf('#8a4a2c'),
} as const;

const strength = (lightness: number): number => 1 - Math.abs(2 * lightness - 1);

function painted(hex: string, floor: number, span: number): number {
  const colour = colourOf(hex);
  const [saturation, lightness] = [saturationOf(colour), lightnessOf(colour)];
  const target = floor + span * lightness;
  return packColour(hueOf(colour), 0.9 * Math.min(saturation, (saturation * strength(lightness)) / strength(target)), target);
}

export function mainSwaps(hex: string): ColourSwaps {
  const main = painted(hex, 0.14, 0.64);
  return [
    [GEAR_COLOUR.edge, shade(main, 0.13)],
    [GEAR_COLOUR.light, shade(main, 0.07)],
    [GEAR_COLOUR.main, main],
    [GEAR_COLOUR.deep, shade(main, -0.1)],
    [GEAR_COLOUR.dark, shade(main, -0.2)],
  ];
}

export function glowSwaps(hex: string): ColourSwaps {
  const glow = colourOf(hex);
  return [
    [GEAR_COLOUR.glow, glow],
    [GEAR_COLOUR.glowLight, shade(glow, 0.16)],
    [GEAR_COLOUR.glowDeep, shade(glow, -0.2)],
  ];
}

export interface GearLook {
  readonly primary: string;
  readonly secondary: string;
  readonly glow: string;
}

export function formSwaps(look: GearLook): ColourSwaps {
  const cloth = painted(look.secondary, 0.09, 0.2);
  return [
    ...mainSwaps(look.primary),
    [GEAR_COLOUR.clothLight, shade(cloth, 0.05)],
    [GEAR_COLOUR.cloth, cloth],
    [GEAR_COLOUR.clothDeep, shade(cloth, -0.05)],
    ...glowSwaps(look.glow),
  ];
}

