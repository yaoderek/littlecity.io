// Cast the net: a shoal she lies by. The crew throw a net over the bar, the gulls come down to it, and it comes
// back aboard with 25 gold of fish (./net.rules.ts; drawn by ./net.show.ts). Once a town day for each shoal:
// after that the word says the shoal is fished out for today. (Sea 29) Only with a fishing net fitted to her craft (the
// Shop's, src/empire/lights/sea/gear.ts): without one the word says she needs one, and nothing is done.

import { contentOf } from '@/empire/lights/shared/content';
import shopLines from '../shop/shop.lines';
import shop from '../shop/shop.rules';
import { townActNear } from '@/life/lights/towns/hail';
import { defineAct, type ActWorld } from './act';
import lines from './acts.lines';
import net from './net.rules';

/** (Sea 29) Her craft has a fishing net fitted (the Shop's). The dinghy never does. */
const netAboard = (w: ActWorld): boolean => {
  const c = w.voyage.craft as { kind: string; ship: number | null } | undefined;
  if (c?.kind === 'dinghy') return false;
  return contentOf(w.empire, shop)?.on(!c || c.kind === 'first' || c.ship === null ? 'first' : c.ship).includes('net') ?? false;
};

export default defineAct({
  name: 'net',
  // (Neighbours 03) Not while a town's act is in reach: her pier's word is the one offered.
  targets: (w) =>
    townActNear(w)
      ? []
      : w.finds
          .filter((f) => f.kind === 'shoal' && w.status(f.id).found)
          .map((f) => ({ id: f.id, x: f.x + 0.5, z: f.z + 0.5, reach: 4.5, r: 1.7 })),
  word: (w, target) => (!netAboard(w) ? shopLines.line('shop.need-net') : contentOf(w.empire, net)?.fished(target.id) ? lines.line('acts.net-done') : lines.line('acts.net')),
  can: (w, target) => netAboard(w) && (contentOf(w.empire, net)?.can(target.id) ?? false),
  do: (w, target) => netAboard(w) && (contentOf(w.empire, net)?.cast(target.id, target.x, target.z) ?? false),
});
