// The one thing there is to do at each port of the far sea (World 26). Pure. Owner: World.
//
//   kalliste   stay for the evening: the whole white town lights its lamps for her
//   goldacre   the harvest run: its grain taken aboard, and unloaded at another port (RUNS)
//   marmora    the arena's challenge: three ships fought off its harbour, each greater than the last (FIGHTS)
//   longwatch  light its first beacon: the fire goes from tower to tower, and the waters they see are lit for good (SEES)
//   saint-maren  ring the abbey's bell: every ship of hers that hears it is whole again, each time she rings it (HEARD)
//   drumhill   watch the match: the village fills the stands, a goal, and the hat goes round for her
//
// Offered at her pier by E, and again, once done, on the water where its recipe says (`deed`, src/world/big/near-places.ts)
// (src/life/lights/sea/acts/deed.act.ts). All but a run and a fight are seen as a film of their own (./<port>/<port>.film.ts), again whenever she
// asks; the gold is paid once, as the film turns for home. Begun and not over as she leaves the game, it is to do still.

import { key } from '@/core/grid';
import { hullLeft, mendShip } from '../../fighting/duel/duel.rules';
import { fleetOf } from '../../fighting/fleet/fleet.rules';
import { layWarship, warshipOf } from '../../fighting/foes/warship/warship.rules';
import { gamesOff } from '@/empire/lights/neighbours/memory';
import { defineRules } from '@/empire/lights/shared/content';

/** Gold for each, the first time: about half a trip's between the towns of its waters (docs/studio/economy/README.md). */
export const DEEDS: Readonly<Record<string, { gold: number }>> = {
  kalliste: { gold: 900 },
  goldacre: { gold: 1600 },
  // (The last of its fights; the two before it: FIGHTS.)
  marmora: { gold: 3500 },
  longwatch: { gold: 1500 },
  'saint-maren': { gold: 4000 },
  drumhill: { gold: 2800 },
};
/** Those that are a load for another port: which, the first of these there is (none of them: her first town). */
export const RUNS: Readonly<Record<string, readonly string[]>> = {
  goldacre: ['kalliste'],
};

/** Those that show her the waters about: how far, round the port's middle. */
export const SEES: Readonly<Record<string, number>> = { longwatch: 125 };

/** Those that mend her ships: how far off one may lie, columns. */
export const HEARD: Readonly<Record<string, number>> = { 'saint-maren': 70 };

/** Those that are fought: a ship for each round (its tier: ../../fighting/foes/warship; how many balls it takes, where fewer) and what the rounds
 *  before the last pay. (World 28) A galleon-tier ship's own 95 were too many for a frigate or galleon with one level of
 *  each upgrade; at 50 both win from a whole hull, with 4 or 5 of 12 left. */
export const FIGHTS: Readonly<Record<string, { tiers: readonly number[]; hits?: readonly (number | undefined)[]; gold: readonly number[] }>> = {
  marmora: { tiers: [2, 3, 4], hits: [undefined, undefined, 50], gold: [800, 1600] },
};
/** Columns out from where she asks for it: its ship as it comes (from the east, before her as she looks at the town), the middle of the waters it is fought in and how wide they are (clear of
 *  the guns of the towers to the west and the south). */
const RING = { comes: 21, east: 7, mid: 17, r: 24 } as const;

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
  /** A fight's round now, from 1, of how many, and its ship while it is on. Null: no fight, or all won. */
  round(id: string): { n: number; of: number; ship: { x: number; z: number } | null } | null;
  /** E: this round's ship comes, out to sea from (x, z). */
  fight(id: string, x: number, z: number): void;
  /** Rounds begun and won in this sitting. */
  readonly fought: readonly { id: string; n: number; won: boolean }[];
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
  /** Rounds won, by its port; whether the next one's ship is out. */
  won: Record<string, number>;
  out: string[];
}

export default defineRules<DeedsBag, Deeds>({
  name: 'deeds',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as { done?: unknown; aboard?: unknown; won?: unknown; out?: unknown };
    const known = (v: unknown, of: object): string[] => (Array.isArray(v) ? [...new Set(v.filter((q): q is string => typeof q === 'string' && Object.hasOwn(of, q)))] : []);
    return {
      done: known(o.done, DEEDS),
      aboard: known(o.aboard, RUNS),
      won: Object.fromEntries(Object.keys(FIGHTS).flatMap((id) => {
        const n = (o.won as Record<string, unknown> | undefined)?.[id];
        return typeof n === 'number' && n >= 1 && n <= FIGHTS[id]!.tiers.length ? [[id, Math.floor(n)]] : [];
      })),
      out: known(o.out, FIGHTS),
    };
  },
  install({ ctx, bag }) {
    let now: string | null = null, asked: string | null = null;
    const brought: string[] = [];
    const pay = (id: string, x: number, z: number): void => {
      if (bag.done.includes(id)) return;
      bag.done.push(id);
      const t = SEES[id] && ctx.townList.find((q) => q.id === id), lit = `deed:${id}`;
      if (t) ctx.s.sea.seaLights = [...ctx.s.sea.seaLights.filter((l) => l.id !== lit), { id: lit, x: Math.floor(t.x), z: Math.floor(t.z), reach: SEES[id]! }];
      ctx.payGold(DEEDS[id]!.gold, key(Math.round(x), 0, Math.round(z)), 'discovery');
      ctx.emit('changed', null);
    };
    const run = (id: string): { to: string; aboard: boolean } | null => {
      const to = RUNS[id] && !bag.done.includes(id) ? (RUNS[id].find((q) => ctx.townList.some((t) => t.id === q)) ?? ctx.townList[0]?.id) : undefined;
      return to === undefined ? null : { to, aboard: bag.aboard.includes(id) };
    };
    const fought: { id: string; n: number; won: boolean }[] = [];
    const ship = (id: string): string => `deed-${id}`;
    const wonOf = (id: string): number => bag.won[id] ?? 0;
    return {
      tick() {
        let changed = false;
        for (const id of [...bag.out]) {
          const w = warshipOf(ctx, ship(id)), n = wonOf(id) + 1, f = FIGHTS[id]!;
          // (Her balls still in the air as it goes under, too.)
          gamesOff(ctx, id, ctx.s.played + 8);
          if (w && !w.sunk) continue;
          bag.out = bag.out.filter((q) => q !== id);
          changed = true;
          if (!w) continue;
          bag.won[id] = n;
          fought.push({ id, n, won: true });
          if (n >= f.tiers.length) pay(id, w.x, w.z);
          else ctx.payGold(f.gold[n - 1]!, key(Math.round(w.x), 0, Math.round(w.z)), 'discovery');
        }
        return changed;
      },
      api: {
        pays: (id) => (!Object.hasOwn(DEEDS, id) ? null : bag.done.includes(id) ? 0 : (FIGHTS[id]?.gold[wonOf(id)] ?? DEEDS[id]!.gold)),
        round(id) {
          const f = FIGHTS[id];
          if (!f || bag.done.includes(id)) return null;
          const w = bag.out.includes(id) ? warshipOf(ctx, ship(id)) : null;
          return { n: Math.min(f.tiers.length, wonOf(id) + 1), of: f.tiers.length, ship: w && !w.sunk ? { x: w.x, z: w.z } : null };
        },
        fight(id, x, z) {
          const f = FIGHTS[id], n = wonOf(id);
          if (!f || bag.done.includes(id) || bag.out.includes(id) || n >= f.tiers.length) return;
          // (All the ports look south: out to sea is that way.)
          layWarship(ctx, ship(id), x + RING.comes, z, 90, { x: x + RING.east, z: z + RING.mid, r: RING.r }, f.tiers[n]!, f.hits?.[n]);
          bag.out.push(id);
          fought.push({ id, n: n + 1, won: false });
          ctx.emit('changed', null);
        },
        fought,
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
          if ((now !== null && now !== asked) || !Object.hasOwn(DEEDS, id) || RUNS[id] || FIGHTS[id]) return false;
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
          for (const v of HEARD[id] ? (fleetOf(ctx)?.ships() ?? []) : []) {
            const craft = { kind: v.kind, ship: v.ship === 'first' ? null : v.ship };
            if (Math.hypot(v.x - x, v.z - z) <= HEARD[id]!) mendShip(ctx, craft, hullLeft(ctx, craft)?.of ?? 0);
          }
          pay(id, x, z);
        },
      },
    };
  },
});
