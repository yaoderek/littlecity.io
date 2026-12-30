// The one thing there is to do at each port of the far sea (World 26). Pure. Owner: World.
//
//   kalliste   stay for the evening: the whole white town lights its lamps for her
//
// Offered once she has talked to the town, on the water where its recipe says (`deed`, src/world/big/near-places.ts), by E
// (src/life/lights/sea/acts/deed.act.ts). It is seen as a film of its own (./<port>/<port>.film.ts), again whenever she
// asks; its gold is paid once, as the film turns for home. Begun and not over as she leaves the game, it is to do still.

import { key } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';

/** Gold for each, the first time: about half a trip's between the towns of its waters (docs/studio/economy/README.md). */
export const DEEDS: Readonly<Record<string, { gold: number }>> = {
  kalliste: { gold: 900 },
};

export interface Deeds {
  /** What it pays now: nothing once done; null: no such deed. */
  pays(id: string): number | null;
  done(id: string): boolean;
  /** She asks for it: its film is due. False: another is under way. */
  begin(id: string): boolean;
  /** The one she asked for that has not been shown yet. */
  readonly asked: string | null;
  /** She sailed off before it could be. */
  drop(): void;
  /** It is being shown; it is over: paid, at (x, z). */
  shown(id: string): void;
  over(id: string, x: number, z: number): void;
}
interface DeedsBag {
  done: string[];
}

export default defineRules<DeedsBag, Deeds>({
  name: 'deeds',
  read(saved) {
    const d = saved && typeof saved === 'object' ? (saved as { done?: unknown }).done : null;
    return { done: Array.isArray(d) ? [...new Set(d.filter((q): q is string => typeof q === 'string' && Object.hasOwn(DEEDS, q)))] : [] };
  },
  install({ ctx, bag }) {
    let now: string | null = null, asked: string | null = null;
    return {
      api: {
        pays: (id) => (!Object.hasOwn(DEEDS, id) ? null : bag.done.includes(id) ? 0 : DEEDS[id]!.gold),
        done: (id) => bag.done.includes(id),
        begin(id) {
          if ((now !== null && now !== asked) || !Object.hasOwn(DEEDS, id)) return false;
          now = asked = id;
          return true;
        },
        get asked() {
          return asked;
        },
        drop: () => void (now === asked && (now = asked = null)),
        shown: (id) => void (asked === id && (asked = null)),
        over(id, x, z) {
          if (now !== id) return;
          now = asked = null;
          if (bag.done.includes(id)) return;
          bag.done.push(id);
          ctx.payGold(DEEDS[id]!.gold, key(Math.round(x), 0, Math.round(z)), 'discovery');
          ctx.emit('changed', null);
        },
      },
    };
  },
});
