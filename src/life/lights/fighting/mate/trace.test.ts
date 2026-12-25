import { appendFileSync } from 'node:fs';
import { beforeAll, test } from 'vitest';
import { loadContentRules } from '@/empire/lights/shared/content';
import { goesOn } from './goes-on.sea';
import { PLACE } from '../wonder-fights/colossus/place';
beforeAll(async () => { await loadContentRules(); });
test('trace', () => {
  const M = PLACE.middle;
  const s = goesOn({ kinds: ['frigate', 'cog', 'cog'], at: { x: M.x + 2, z: M.z - 26, heading: 180 }, slot: 'colossus', seed: 3 });
  s.run(6, () => (s.helm.throttle = 1)); s.leave();
  const t0 = s.now(); let last = -9;
  s.run(130, () => { const t = s.now() - t0; if (t - last < 2) return; last = t; const n = s.colossus!.now;
    appendFileSync('/tmp/trace.txt', `${t.toFixed(0)} ${n.phase} lead ${s.fl.lead} ` + s.fl.ships().map((q) => `${Math.round(q.x - M.x)},${Math.round(q.z - M.z)},${Math.round(q.heading)} ${q.order ? JSON.stringify(q.order) : ''}`).join(' | ') + '\n'); });
});
