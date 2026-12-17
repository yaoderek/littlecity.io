// The sea's life (Life 01): what she has met. The life itself is drawn by the town (./sealife.show.ts) from the chart's
// waters and the seed: nothing of it is saved. What is kept is only her firsts, so the first pod of dolphins is
// greeted (a line and a Missions row, a delight with no task) and the first whale is named, once each, ever.
//
// Its bag (`state.content.sealife`): the firsts she has had, by name ('dolphins', 'whale').

import { defineRules } from '@/empire/lights/shared/content';

export const FIRSTS = ['dolphins', 'whale'] as const;
export type First = (typeof FIRSTS)[number];

export interface SealifeBag {
  met: First[];
}

export interface Sealife {
  /** Has she met this before? */
  met(what: First): boolean;
  /** She meets it now: true the first time ever. */
  meet(what: First): boolean;
}

export default defineRules<SealifeBag, Sealife>({
  name: 'sealife',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const met = Array.isArray(o.met) ? FIRSTS.filter((f) => (o.met as unknown[]).includes(f)) : [];
    return { met };
  },
  install({ bag }) {
    return {
      api: {
        met: (what) => bag.met.includes(what),
        meet(what) {
          if (bag.met.includes(what)) return false;
          bag.met.push(what);
          return true;
        },
      },
    };
  },
});
