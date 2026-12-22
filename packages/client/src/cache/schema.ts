import { ByteReader, ByteWriter, packNibbles, unpackNibbles } from './bytes.ts';

export interface Codec<T> {
  write(writer: ByteWriter, value: T): void;
  read(reader: ByteReader): T;
}

export type ValueOf<C> = C extends Codec<infer T> ? T : never;

type Shape = Readonly<Record<string, Codec<unknown>>>;
type Fields<S extends Shape> = { readonly [K in keyof S]: ValueOf<S[K]> };
type Kinds<S extends Readonly<Record<string, Shape>>> = { readonly [K in keyof S & string]: { readonly kind: K } & Fields<S[K]> }[keyof S & string];
type Row<C extends readonly Codec<unknown>[]> = { readonly [I in keyof C]: ValueOf<C[I]> };

export const whole: Codec<number> = { write: (writer, value) => writer.varint(value), read: (reader) => reader.varint() };
export const signed: Codec<number> = { write: (writer, value) => writer.signed(value), read: (reader) => reader.signed() };
export const fixed = (steps: number): Codec<number> => ({ write: (writer, value) => writer.signed(Math.round(value * steps)), read: (reader) => reader.signed() / steps });
export const real: Codec<number> = { write: (writer, value) => writer.f32(value), read: (reader) => reader.f32() };
export const byte: Codec<number> = { write: (writer, value) => writer.byte(value), read: (reader) => reader.byte() };
export const text: Codec<string> = { write: (writer, value) => writer.text(value), read: (reader) => reader.text() };
export const flag: Codec<boolean> = { write: (writer, value) => writer.byte(value ? 1 : 0), read: (reader) => reader.byte() === 1 };

export const bytes: Codec<Uint8Array> = {
  write: (writer, value) => {
    writer.varint(value.length);
    writer.append(value);
  },
  read: (reader) => reader.take(reader.varint()),
};

export const nibbles: Codec<Uint8Array> = {
  write: (writer, value) => {
    writer.varint(value.length);
    writer.append(packNibbles(value));
  },
  read: (reader) => {
    const count = reader.varint();
    return unpackNibbles(reader.take(Math.ceil(count / 2)), count);
  },
};

export const oneOf = <T extends string>(options: readonly T[]): Codec<T> => ({
  write: (writer, value) => {
    const index = options.indexOf(value);
    if (index < 0) throw new Error(`"${value}" is not one of ${options.join(', ')}`);
    writer.byte(index);
  },
  read: (reader) => {
    const index = reader.byte();
    const value = options[index];
    if (value === undefined) throw new Error(`there is no option ${index} among ${options.join(', ')}`);
    return value;
  },
});

export const maybe = <T>(item: Codec<T>): Codec<T | null> => ({
  write: (writer, value) => {
    writer.byte(value === null ? 0 : 1);
    if (value !== null) item.write(writer, value);
  },
  read: (reader) => (reader.byte() === 0 ? null : item.read(reader)),
});

export const list = <T>(item: Codec<T>): Codec<readonly T[]> => ({
  write: (writer, values) => {
    writer.varint(values.length);
    for (const value of values) item.write(writer, value);
  },
  read: (reader) => Array.from({ length: reader.varint() }, () => item.read(reader)),
});

export const row = <const C extends readonly Codec<unknown>[]>(...items: C): Codec<Row<C>> => ({
  write: (writer, values) => items.forEach((item, index) => item.write(writer, values[index])),
  read: (reader) => items.map((item) => item.read(reader)) as unknown as Row<C>,
});

export const record = <S extends Shape>(shape: S): Codec<Fields<S>> => ({
  write: (writer, value) => {
    for (const [name, item] of Object.entries(shape)) item.write(writer, value[name]);
  },
  read: (reader) => Object.fromEntries(Object.entries(shape).map(([name, item]) => [name, item.read(reader)])) as Fields<S>,
});

export function kinds<S extends Readonly<Record<string, Shape>>>(shapes: S): Codec<Kinds<S>> {
  const kind = oneOf(Object.keys(shapes));
  const bodies = new Map(Object.entries(shapes).map(([name, shape]) => [name, record(shape)]));
  return {
    write: (writer, value) => {
      kind.write(writer, value.kind);
      bodies.get(value.kind)!.write(writer, value);
    },
    read: (reader) => {
      const name = kind.read(reader);
      return { kind: name, ...(bodies.get(name)!.read(reader) as object) } as Kinds<S>;
    },
  };
}

export function encode<T>(codec: Codec<T>, value: T): Uint8Array {
  const writer = new ByteWriter();
  codec.write(writer, value);
  return writer.finish();
}

export function decode<T>(codec: Codec<T>, bytes: Uint8Array): T {
  const reader = new ByteReader(bytes);
  const value = codec.read(reader);
  if (reader.remaining !== 0) throw new Error(`a record has ${reader.remaining} unread bytes`);
  return value;
}
