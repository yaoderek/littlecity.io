// The gold block: a playtester's piece (Derek, 2026-12-25): set down, it pays GOLD_BLOCK gold, once in an empire. Pure.
// It is on the bar of the dev site and a local build only (src/ui/lights/tray.ts); undone or erased, it pays nothing more.
//
// Its bag (`state.content['gold-block']`): whether it has paid.

import { defineRules } from '@/empire/lights/shared/content';

export const GOLD_BLOCK = 100_000;

export interface GoldBlock {
  /** It has paid: there is no other. */
  readonly used: boolean;
}

export default defineRules<{ used: boolean }, GoldBlock>({
  name: 'gold-block',
  read: (saved) => ({ used: (saved as { used?: unknown } | null)?.used === true }),
  install({ ctx, bag }) {
    let seen = -1;
    return {
      tick() {
        const w = ctx.ownerWorld ?? ctx.world;
        if (bag.used || !w || w.nextSeq === seen) return false;
        seen = w.nextSeq;
        for (const [at, b] of w.blocks) {
          if (b.kind !== 'goldblock') continue;
          bag.used = true;
          ctx.s.gold += GOLD_BLOCK;
          ctx.emit('earned', { at, gold: GOLD_BLOCK, why: 'salvage' });
          return true;
        }
        return false;
      },
      api: {
        get used() {
          return bag.used;
        },
      },
    };
  },
});
