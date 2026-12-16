// (Platform 17b) The world map painted off the page's thread (./worldmap-pass.ts): the same painter (./worldmap.ts).
// Each message is a world to paint; the answer is the pixels where it differs from the last one painted (all of it
// the first time, or none), the rect's alone, handed over (not copied).

import { chartPainter, chartWorld, dirtyRect, type ChartWorld, type WorldMapInput } from './worldmap';

export interface MapAsk {
  id: number;
  input: WorldMapInput;
}
export interface MapAnswer {
  id: number;
  size: number;
  /** The columns painted (end exclusive), or null: nothing changed. */
  rect: [number, number, number, number] | null;
  /** All of the map (the rect is the whole chart, painted afresh). */
  full: boolean;
  /** The rect's pixels, RGBA, (rect's width × the map's scale) a row. */
  px: Uint8ClampedArray | null;
}

let world: ChartWorld | null = null;
let done: WorldMapInput | null = null;

const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);
self.onmessage = (e: MessageEvent<MapAsk>) => {
  const { id, input } = e.data;
  const same = done !== null && done.size === input.size;
  const rect = same ? dirtyRect(done!, input) : null;
  world = chartWorld(input, world);
  done = input;
  if (same && !rect) {
    post({ id, size: input.size, rect: null, full: false, px: null } satisfies MapAnswer);
    return;
  }
  const r = rect ?? ([0, 0, input.size, input.size] as [number, number, number, number]);
  const p = chartPainter(world, undefined, r, true);
  while (!p.step(1 << 20));
  post({ id, size: input.size, rect: r, full: !rect, px: p.out } satisfies MapAnswer, [p.out.buffer]);
};
