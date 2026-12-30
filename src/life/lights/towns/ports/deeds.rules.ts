// The one thing there is to do at each port of the far sea (World 26). Pure. Owner: World.
//
//   kalliste   stay for the evening: the whole white town lights its lamps for her
//   goldacre   the harvest run: its grain taken aboard, and unloaded at another port (RUNS)
//
// Offered once she has talked to the town, on the water where its recipe says (`deed`, src/world/big/near-places.ts), by E
// (src/life/lights/sea/acts/deed.act.ts). All but a run are seen as a film of their own (./<port>/<port>.film.ts), again whenever she
// asks; the gold is paid once, as the film turns for home. Begun and not over as she leaves the game, it is to do still.

import { key } from '@/core/grid';
import { defineRules } from '@/empire/lights/shared/content';

/** Gold for each, the first time: about half a trip's between the towns of its waters (docs/studio/economy/README.md). */
export const DEEDS: Readonly<Record<string, { gold: number }>> = {
  kalliste: { gold: 900 },
  goldacre: { gold: 1600 },
};
/** Those that are a load for another port: which, the first of these there is (none of them: her first town). */
export const RUNS: Readonly<Record<string, readonly string[]>> = {
  goldacre: ['kalliste'],
};

export interface Deeds {
  /** What it pays now: nothing once done; null: no such deed. */
  pays(id: string): number | null;
  done(id: string): boolean;
  /** The load of a run: the town it goes to, and whether it is aboard. Null: no run, or done. */
  run(id: string): { to: string; aboard: boolean } | null;
  /** E at the one end or the other: taken aboard; unloaded and paid, at (x, z). */
  carry(id: string, x: number, z: number): void;
  /** Loads brought in this sitting: the town each went to. */
  readonly brought: readonly string[];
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
  /** The runs whose load is aboard. */
  aboard: string[];
}

export default defineRules<DeedsBag, Deeds>({
  name: 'deeds',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as { done?: unknown; aboard?: unknown };
    const known = (v: unknown, of: object): string[] => (Array.isArray(v) ? [...new Set(v.filter((q): q is string => typeof q === 'string' && Object.hasOwn(of, q)))] : []);
    return { done: known(o.done, DEEDS), aboard: known(o.aboard, RUNS) };
  },
  install({ ctx, bag }) {
    let now: string | null = null, asked: string | null = null;
    const brought: string[] = [];
    const pay = (id: string, x: number, z: number): void => {
      if (bag.done.includes(id)) return;
      bag.done.push(id);
      ctx.payGold(DEEDS[id]!.gold, key(Math.round(x), 0, Math.round(z)), 'discovery');
      ctx.emit('changed', null);
    };
    const run = (id: string): { to: string; aboard: boolean } | null => {
      const to = RUNS[id] && !bag.done.includes(id) ? (RUNS[id].find((q) => ctx.townList.some((t) => t.id === q)) ?? ctx.townList[0]?.id) : undefined;
      return to === undefined ? null : { to, aboard: bag.aboard.includes(id) };
    };
    return {
      api: {
        pays: (id) => (!Object.hasOwn(DEEDS, id) ? null : bag.done.includes(id) ? 0 : DEEDS[id]!.gold),
        done: (id) => bag.done.includes(id),
        run,
        carry(id, x, z) {
          const r = run(id);
          if (!r) return;
          if (!r.aboard) {
            bag.aboard.push(id);
            return ctx.emit('changed', null);
          }
          bag.aboard = bag.aboard.filter((q) => q !== id);
          brought.push(r.to);
          pay(id, x, z);
        },
        brought,
        begin(id) {
          if ((now !== null && now !== asked) || !Object.hasOwn(DEEDS, id) || RUNS[id]) return false;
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
          pay(id, x, z);
        },
      },
    };
  },
});
