// (Look 10) A big mesh drawn a part at a time: the great hulls cost some 15 ms each the first time on a fast machine, too much
// for one frame on a phone. A drawing is a generator that rests between its parts; whoever has a frame to spare calls
// `drawSome`, and the mesh, asked for, finishes whatever is left. The mesh is the same either way. Owner: Look.

import type { MeshBuilder, MeshData } from '@/gen/mesh';
import { cached } from '@/parts/lights/art';

interface Begun {
  b: MeshBuilder;
  parts: Generator<undefined, void>;
}
/** Under way (null: done). */
const begun = new Map<string, Begun | null>();
const begin = (key: string, start: () => Begun): Begun | null => {
  if (!begun.has(key)) begun.set(key, start());
  return begun.get(key)!;
};
/** One part more of it. */
export function drawSome(key: string, start: () => Begun): void {
  begin(key, start)?.parts.next();
}
/** The mesh, what is left of it drawn now. */
export const drawnWhole = (key: string, start: () => Begun): MeshData => cached(key, () => {
  const { b, parts } = begin(key, start) ?? start();
  while (!parts.next().done);
  begun.set(key, null);
  return b.build();
});
