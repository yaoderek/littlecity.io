// The gift named once (Lighthouses 05; Slice 01 left only this of the price seen: nothing is carried out to a
// lighthouse any more, no casks or blocks on the pier, her deck or in a rower's arms).
//
//   the gift      the rules' `lighthouseGift` (once in a save, at the relight): its line in the sea's own pill
//                 over the tower once the lamp has flared, the lighthouse's own (`<name>.gift`) when it has one,
//                 else the plain "From its store: 12 blocks"; blocks fly to the Blocks count as a find's do.
//
// Nothing here is saved, and nothing is shown again on a later visit: the gift's line follows the event only.

import { CELL_H } from '@/core/grid';
import type { Empire } from '@/empire/lights-api';
import { t } from '@/i18n';
import { defineSystem, type LifeStage } from '@/life/api';
import { empireOf } from '@/life/lights/empire';
import { riseTo } from '@/life/lights/gold.system';
import { groundY } from '@/life/lights/paths';
import { sayAtSea } from '@/life/lights/sea/show';
import type { ShapePlan } from '@/resolve/plan';
import lines from './price.lines';
import { lampOf } from './slot';

/**
 * The gift's line: seconds after the rules give it (the lamp has flared by then), seconds it stays, how high over
 * the rock at a plain tower, and how far over the top of a lamp a lighthouse's own drawing says (../slot.ts `lampOf`).
 */
const GIFT = { after: 2.6, life: 6, y: 5.4, clear: 0.75, cards: 8 } as const;

interface State {
  stage: LifeStage;
  shape: ShapePlan | null;
  empire: Empire | null;
  offs: (() => void)[];
  /** Gifts waiting to be named: seconds until, the blocks that came with it. */
  gifts: { id: string; name: string; wait: number; blocks: number }[];
  unsay: (() => void) | null;
}

/** The gift's line: the lighthouse's own when its lines have one, else the plain one (its blocks). */
export function giftLine(name: string, blocks: number): string | null {
  const own = `${name}.gift`;
  const said = t(own, { n: blocks });
  if (said !== own) return said;
  return blocks > 0 ? lines.line('price.gift', { n: blocks }) : null;
}

function listen(st: State, e: Empire | null): void {
  for (const off of st.offs) off();
  st.offs = [];
  st.empire = e;
  st.gifts = [];
  if (!e) return;
  st.offs.push(
    e.on('lighthouseGift', (p) => st.gifts.push({ id: p.id, name: p.name, wait: GIFT.after, blocks: 0 })),
    // (The gift's blocks are told beside it, before or after: they are the last gift's.)
    e.on('blocks', (p) => {
      if (p.why !== 'lighthouse') return;
      const g = st.gifts[st.gifts.length - 1];
      if (g) g.blocks += p.n;
      else st.gifts.push({ id: '', name: '', wait: GIFT.after, blocks: p.n });
    }),
    e.on('lighthouseGift', (p) => {
      // (Blocks told first: they wait under no name; this is their lighthouse.)
      const loose = st.gifts.findIndex((g) => g.id === '');
      if (loose < 0) return;
      const [g] = st.gifts.splice(loose, 1);
      const mine = st.gifts.find((q) => q.id === p.id);
      if (mine && g) mine.blocks += g.blocks;
    }),
  );
}

/** Name a gift: the pill over its tower, and its blocks flying to the count. */
function nameGift(st: State, g: State['gifts'][number]): void {
  const e = st.empire;
  const l = e?.lighthouses().find((q) => q.id === g.id);
  if (!l) return;
  const text = giftLine(g.name, g.blocks);
  const x = Math.floor(l.x) + 0.5, z = Math.floor(l.z) + 0.5;
  const y = Math.max(CELL_H, groundY(st.shape, l.x, l.z));
  if (text) {
    st.unsay?.();
    const own = lampOf(l.n);
    st.unsay = sayAtSea({ ui: 'sea-gift', text, x, y: y + (own ? Math.max(GIFT.y, own.top + GIFT.clear) : GIFT.y), z, life: GIFT.life }, st.stage);
  }
  if (g.blocks > 0) riseTo(st.stage, x, y + 1.2, z, Math.min(GIFT.cards, g.blocks), { card: 'blocks', big: 1.25, up: 1.6 });
}

export default defineSystem<State>({
  id: 'lights.lighthouses.price',
  order: 45,
  create: (ctx) => ({ stage: ctx.stage, shape: null, empire: null, offs: [], gifts: [], unsay: null }),
  sync(st, next) {
    st.shape = next.shape;
  },
  update(st, dt) {
    const e = empireOf(st.stage) as unknown as Empire | null;
    if (e !== st.empire) listen(st, e);
    for (let i = st.gifts.length - 1; i >= 0; i--) {
      const g = st.gifts[i]!;
      if ((g.wait -= dt) > 0) continue;
      st.gifts.splice(i, 1);
      if (g.id !== '') nameGift(st, g);
    }
  },
  dispose(st) {
    for (const off of st.offs) off();
    st.unsay?.();
  },
});
