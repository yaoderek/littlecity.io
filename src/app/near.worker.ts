// (Platform 31, Derek's notes M2) The near sea made off the page's thread (./near-soon.ts; here in src/app, which may import the town maker): the same world the page
// would make (`nearWorldOf`, deterministic for its seed), sent back whole (Maps and typed arrays clone as they are).
// (The world's towns are grown by the town maker, handed over by this import as the page's boot does.)
import '@/life/lights/towns/grow';
import { nearWorldOf } from '@/world/big/empire-world';

self.onmessage = (e: MessageEvent<{ seed: number; nations?: boolean; landing?: 1 | 2 | 3 | 4 | 5 | 6 }>) => {
  try {
    self.postMessage(nearWorldOf(e.data.seed, e.data));
  } catch (err) {
    // (Not a world: the page makes its own. What went wrong is said for the tools.)
    self.postMessage({ error: String((err as Error)?.stack ?? err).slice(0, 2000) });
  }
};
