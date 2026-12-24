import type { Node } from 'three/webgpu';
import { Break, If, int, Loop } from 'three/tsl';

export type Float = Node<'float'>;
export type Int = Node<'int'>;
export type Bool = Node<'bool'>;
export type IVec2 = Node<'ivec2'>;
export type Vec2 = Node<'vec2'>;
export type Vec3 = Node<'vec3'>;
export type Vec4 = Node<'vec4'>;

export function each(count: number, name: string, body: (index: Int) => void): void {
  const range = { start: int(0), end: int(count), type: 'int', condition: '<', name };
  Loop(range as Parameters<typeof Loop>[0] & typeof range, ((found: Readonly<Record<string, Int>>) => body(found[name]!)) as never);
}

export function stopIf(done: Bool): void {
  If(done, () => {
    Break();
  });
}
