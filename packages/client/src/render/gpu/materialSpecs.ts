import type { Material, Vector3, Vector4 } from 'three';
import type { TextureLibrary } from '../../lowpoly/materials.ts';
import type { FieldSurface } from '../surface/fieldLights.ts';
import type { LiquidPalette } from '../world/liquidSurface.ts';

export interface Live<Value> {
  readonly value: Value;
}

export interface FieldSpec {
  readonly kind: 'field';
  readonly actorFill: number;
  readonly surface: FieldSurface;
  readonly pane?: boolean;
  readonly library?: TextureLibrary;
  readonly ground?: { readonly layers: Vector4; readonly repeats: Vector4 };
  readonly scatterFade?: { readonly from: number; readonly to: number };
  readonly cut?: { readonly from: Live<Vector3>; readonly to: Live<Vector3>; readonly near: number; readonly reach: number; readonly radius: number };
}

export interface LiquidSpec {
  readonly kind: 'liquid';
  readonly palette: LiquidPalette;
  readonly time: Live<number>;
}

export interface GlowSpec {
  readonly kind: 'glow';
  readonly chroma: number;
}

export interface HazySpec {
  readonly kind: 'hazy';
  readonly share: number;
}

export interface PlainSpec {
  readonly kind: 'liquidMark' | 'sky' | 'beam' | 'sprite' | 'streak' | 'splash' | 'mote';
}

export type MaterialSpec = FieldSpec | LiquidSpec | GlowSpec | HazySpec | PlainSpec;

const SPECS = new WeakMap<Material, MaterialSpec>();

export function describe<T extends Material>(material: T, spec: MaterialSpec): T {
  SPECS.set(material, spec);
  return material;
}

export const specOf = (material: Material): MaterialSpec | undefined => SPECS.get(material);

export function extendField<T extends Material>(material: T, extra: Partial<Omit<FieldSpec, 'kind'>>): T {
  const spec = SPECS.get(material);
  if (spec?.kind === 'field') SPECS.set(material, { ...spec, ...extra });
  return material;
}

export function copySpec<T extends Material>(from: Material, to: T): T {
  const spec = SPECS.get(from);
  if (spec) SPECS.set(to, spec);
  return to;
}
