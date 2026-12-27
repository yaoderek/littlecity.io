// Put it on (Sea 50): what came up out of a wreck hangs by her a few seconds, and E puts it on the ship she steers (../wrecks).
import { contentOf } from '@/empire/lights/shared/content';
import { hangAt, HANG } from '../wrecks/hang';
import lines from '../wrecks/wrecks.lines';
import wrecks from '../wrecks/wrecks.rules';
import { defineAct } from './act';

export default defineAct({
  name: 'wreck-find',
  targets(w) {
    const r = contentOf(w.empire, wrecks)?.asking;
    // (Nearer than anything else she may be offered: it goes in a few seconds.)
    if (!r) return [];
    const at = hangAt(w.voyage.boat, w.voyage.craft.kind, r.side);
    return [{ id: 'wreck-find', ...at, reach: 20, y: HANG.high - 1.5, first: true }];
  },
  word(w) {
    const thing = contentOf(w.empire, wrecks)?.asking?.thing;
    return lines.line(thing?.kind === 'rare' && thing.id !== 'patched' ? 'wrecks.take' : 'wrecks.put');
  },
  can: () => true,
  do: (w) => contentOf(w.empire, wrecks)?.put() ?? false,
});
