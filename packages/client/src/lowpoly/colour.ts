import { Color, SRGBColorSpace } from 'three';

const HUE_BITS = 6;
const SATURATION_BITS = 4;
const LIGHTNESS_BITS = 6;
export const HUE_STEPS = 1 << HUE_BITS;
export const SATURATION_STEPS = 1 << SATURATION_BITS;
export const LIGHTNESS_STEPS = 1 << LIGHTNESS_BITS;

const quantise = (value: number, steps: number): number => Math.min(steps - 1, Math.max(0, Math.round(value * (steps - 1))));

export function packColour(hue: number, saturation: number, lightness: number): number {
  const turn = ((hue % 1) + 1) % 1;
  const hueStep = Math.round(turn * HUE_STEPS) % HUE_STEPS;
  return (hueStep << (SATURATION_BITS + LIGHTNESS_BITS)) | (quantise(saturation, SATURATION_STEPS) << LIGHTNESS_BITS) | quantise(lightness, LIGHTNESS_STEPS);
}

export const hueOf = (colour: number): number => (colour >> (SATURATION_BITS + LIGHTNESS_BITS)) / HUE_STEPS;
export const saturationOf = (colour: number): number => ((colour >> LIGHTNESS_BITS) & (SATURATION_STEPS - 1)) / (SATURATION_STEPS - 1);
export const lightnessOf = (colour: number): number => (colour & (LIGHTNESS_STEPS - 1)) / (LIGHTNESS_STEPS - 1);

const scratch = new Color();
const hsl = { h: 0, s: 0, l: 0 };

export function colourOf(hex: string | number): number {
  scratch.set(hex).getHSL(hsl, SRGBColorSpace);
  return packColour(hsl.h, hsl.s, hsl.l);
}

export function shade(colour: number, lightnessShift: number): number {
  return packColour(hueOf(colour), saturationOf(colour), lightnessOf(colour) + lightnessShift);
}

const mixed = new Map<number, Color>();

export function linearOf(colour: number, into: Color = new Color()): Color {
  let known = mixed.get(colour);
  if (!known) mixed.set(colour, (known = new Color().setHSL(hueOf(colour), saturationOf(colour), lightnessOf(colour), SRGBColorSpace)));
  return into.copy(known);
}

export function srgbBytesOf(colour: number): readonly [number, number, number] {
  linearOf(colour, scratch);
  const rgb = { r: 0, g: 0, b: 0 };
  scratch.getRGB(rgb, SRGBColorSpace);
  return [Math.round(rgb.r * 255), Math.round(rgb.g * 255), Math.round(rgb.b * 255)];
}
