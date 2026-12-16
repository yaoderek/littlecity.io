// (Platform 17) The chart's geography made off the page's thread (./soon.ts): the same code, handed back whole.
import { geography } from './geography';

const g = geography();
(self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(g, [g.height.buffer, g.material.buffer, g.shelf.buffer, g.trees.buffer]);
