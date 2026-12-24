// (Platform 17) The chart's geography made off the page's thread (./soon.ts): the same code, handed back whole.
// (World 17) Which land, as the page asks: an Empire's own.
import { geography, type Land } from './geography';

self.onmessage = (e: MessageEvent<{ land: Land }>) => {
  const g = geography(e.data.land);
  (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(g, [g.height.buffer, g.material.buffer, g.shelf.buffer, g.trees.buffer]);
};
