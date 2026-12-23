// (Platform 17b, Tiles T4) The world map painted off the page's thread (./worldmap-pass.ts): the same painter
// (./worldmap.ts), as a pyramid of image tiles (./tiles/image-tiles.ts). The page sends the world as it changes and the
// tiles it needs; the worker paints a tile at a time (the root at once, then the wanted, then the rest of the chart
// nearest first), and sends each painted tile with its mips in a buffer handed over, which comes back after upload.

import { createImageHost, type HostCounts, type TileOut } from './tiles/image-tiles';
import type { WorldMapInput } from './worldmap';

export type MapAsk =
  /** (Platform 33) `land`: absent, the land is as it was last sent (its three pictures are 6 MB to copy). */
  | { kind: 'world'; input: Omit<WorldMapInput, 'height'> & { height?: WorldMapInput['height'] } }
  | { kind: 'want'; keys: number[] }
  | { kind: 'drop'; keys: number[] }
  | { kind: 'back'; buf: ArrayBuffer };
export interface MapAnswer {
  tiles: TileOut[];
  /** Every wanted tile is painted as far as it can be and sent. */
  wantedDone: boolean;
  counts: HostCounts;
}

const host = createImageHost();
let land: Pick<WorldMapInput, 'height' | 'material' | 'shelf'> = { height: [] };
const post = (self as unknown as { postMessage(m: unknown, t?: Transferable[]): void }).postMessage.bind(self);
let running = false;
let lastDone = false;
const run = (): void => {
  const r = host.pump();
  if (r.out.length > 0 || r.wantedDone !== lastDone) {
    lastDone = r.wantedDone;
    post({ tiles: r.out, wantedDone: r.wantedDone, counts: host.counts } satisfies MapAnswer, r.out.map((o) => o.buf));
  }
  // (A tile at a time, so a change of what is wanted is read between tiles.)
  if (r.more) setTimeout(run, 0);
  else running = false;
};
self.onmessage = (e: MessageEvent<MapAsk>) => {
  const m = e.data;
  if (m.kind === 'world') {
    const { height, material, shelf } = m.input;
    if (height) land = { height, material, shelf };
    host.setWorld({ ...m.input, ...land });
  }
  else if (m.kind === 'want') host.want(m.keys);
  else if (m.kind === 'drop') for (const k of m.keys) host.drop(k);
  else host.back(m.buf);
  if (!running) {
    running = true;
    setTimeout(run, 0);
  }
};
