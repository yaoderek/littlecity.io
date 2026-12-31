// The submersible's missile (Fighting 36): one aboard, flown by hand, and what its blast does to ships. Pure.
//
//   aboard   every submersible has one aboard as she is launched; no buying, no weapon to choose
//   another  MISSILE.price gold, aboard at once (Derek, 2026-12-25: no waiting)
//   away     while it flies she lies under water: no foe sees her and it costs her no air
//   the hit  the Free game's nuke does the blocks (./missile.show.ts sets it off); here, as its wave reaches each: every
//            ordinary ship and gun within MISSILE.sinks columns is beaten, a boss loses MISSILE.bite of its health (never its last), hers in it are
//            wounded to sinking, and ships out to MISSILE.pushes are shoved away
// Its bag (`state.content.missile`): when each boat's next is ready (by her id; -1: her tube is empty), and how many she flew.

import { CELL_H } from '@/core/grid';
import { domeParts } from '../../fighting/blast/shield';
import { atHelmOf, blowFoe, craftKey, enemy, foeById, foesOf, goneOf, hideShips, moveFoe, shipsSeen, struckWith, type Foe, type FoeCraft } from '@/empire/lights/fighting/foes';
import { defineRules } from '@/empire/lights/shared/content';
import { wrongTown } from '@/empire/lights/neighbours/memory';
import { hurtShip } from '../../fighting/duel/duel.rules';

export const MISSILE = {
  /** Gold for another (about a twentieth of one good trip at the ironclad's stage, docs/studio/economy/README.md). */
  price: 1000,
  /** Columns from the blast an ordinary ship or a gun is beaten within; a boss's share of health; how far ships are shoved, and how far they go. */
  sinks: 22,
  bite: 0.25,
  pushes: 48,
  shove: 5,
  /** The nuke's wave as it is drawn (src/life/mischief/nuke-timing.ts): how far, in how long. */
  wave: { far: 47, time: 1.14 },
  /** A town whose middle is this near the blast is hit by it (columns). */
  town: 30,
} as const;

/** What is never beaten in one: the monsters and the great fights. */
const BOSSES: ReadonlySet<string> = new Set(['kraken', 'serpent', 'angler', 'sirens', 'colossus', 'cathedral', 'floating-isles', 'harpooners', 'warships-battleship', 'last-battle', 'last-field', 'last-shield']);
export const isBoss = (f: Pick<Foe, 'owner' | 'id'>): boolean => BOSSES.has(f.owner) || [...BOSSES].some((b) => f.id.startsWith(`${b}-`));

export interface MissileBag {
  next: Record<string, number>;
  flown: number;
}

export interface MissileState {
  aboard: boolean;
  price: number;
  canPay: boolean;
}

export interface Missile {
  /** At the helm of a submersible: her tube; else null. */
  state(): MissileState | null;
  /** (Look 11) One is aboard this submersible of hers. */
  aboard(ship: number): boolean;
  /** It leaves the tube. False: none aboard. */
  launch(): boolean;
  /** Pays for another, aboard at once. False: one is aboard, or not the gold. */
  buy(): boolean;
  readonly flying: boolean;
  /** Its blast at a point (world units up). */
  blast(p: { x: number; y: number; z: number }): void;
  /** The flight is over (the view is home): she may come up. */
  home(): void;
  /** How many she has flown. */
  readonly flown: number;
  /** Ships beaten by the last blast. */
  readonly sunk: number;
  /** (A prepared scene) One aboard now. */
  load(): void;
}

interface Due {
  at: number;
  run(): void;
}

export default defineRules<MissileBag, Missile>({
  name: 'missile',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const next: Record<string, number> = {};
    const n = o.next && typeof o.next === 'object' && !Array.isArray(o.next) ? (o.next as Record<string, unknown>) : {};
    for (const [k, v] of Object.entries(n)) if (/^\d+$/.test(k) && typeof v === 'number' && Number.isFinite(v)) next[k] = v;
    return { next, flown: typeof o.flown === 'number' && Number.isFinite(o.flown) ? Math.max(0, Math.floor(o.flown)) : 0 };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let flying = false, sunk = 0;
    /** The boat it left (her craft's key), lying safe under water. */
    let safe: string | null = null;
    hideShips(ctx, 'missile', (key) => key === safe);
    let due: Due[] = [];
    const her = () => {
      const h = atHelmOf(ctx);
      return h?.craft?.kind === 'submersible' && h.craft.ship !== null && !goneOf(ctx, h.craft) ? { ...h, key: String(h.craft.ship) } : null;
    };
    /** Ready again: the tube is as new, nothing kept. */
    const look = (key: string): number | undefined => {
      const at = bag.next[key];
      // (A save from when one took time to make ready: it is ready.)
      if (at !== undefined && at >= 0) delete bag.next[key];
      return bag.next[key];
    };
    const beat = (id: string, share: number): boolean => {
      const f = foeById(ctx, id);
      if (!f) return false;
      const left = f.hits - f.taken, n = share >= 1 ? left : Math.min(left - 1, Math.ceil(f.hits * share));
      if (n > 0) struckWith(ctx, 'missile', () => blowFoe(ctx, id, n));
      return share >= 1 && n > 0;
    };
    /** When the wave is at `d` columns (seconds after the bang). */
    const reaches = (d: number): number => {
      const { far, time } = MISSILE.wave;
      return d >= far ? time + (d - far) * 0.03 : time * (1 - (1 - d / far) ** (1 / 2.4));
    };
    const api: Missile = {
      state() {
        const h = her();
        if (!h) return null;
        return { aboard: look(h.key) === undefined, price: MISSILE.price, canPay: s.gold >= MISSILE.price };
      },
      aboard: (ship) => look(String(ship)) === undefined,
      launch() {
        const h = her();
        if (!h || flying || look(h.key) !== undefined) return false;
        bag.next[h.key] = -1;
        bag.flown++;
        flying = true;
        sunk = 0;
        safe = craftKey(h.craft!);
        ctx.emit('changed', null);
        return true;
      },
      buy() {
        const h = her();
        if (!h || look(h.key) !== -1 || s.gold < MISSILE.price) return false;
        s.gold -= MISSILE.price;
        delete bag.next[h.key];
        ctx.emit('changed', null);
        return true;
      },
      get flying() {
        return flying;
      },
      blast(p) {
        const high = Math.max(0, p.y - CELL_H);
        for (const f of foesOf(ctx) as Foe[]) {
          // (Fighting 52) Under the last ring's shield, and it burst on it.
          if (domeParts(p, { x: f.x, y: f.muzzle ?? 0, z: f.z })) continue;
          const half = Math.min(4, (f.long ?? f.r * 2) / 2), dx = f.x - p.x, dz = f.z - p.z, flat = Math.hypot(dx, dz);
          const d = Math.hypot(Math.max(0, flat - half), f.muzzle === undefined ? high * 0.7 : f.muzzle - p.y), id = f.id;
          if (d <= MISSILE.sinks) {
            const boss = isBoss(f), ship = f.afloat && !boss;
            due.push({ at: s.played + reaches(d), run: () => void (beat(id, boss ? MISSILE.bite : 1) && ship && sunk++) });
          } else if (f.afloat && flat < MISSILE.pushes && enemy(f) && f.heading !== null && !isBoss(f)) {
            // Shoved off over a second, less the further it lies, its bow swung with it.
            const by = MISSILE.shove * (1 - (flat - MISSILE.sinks) / (MISSILE.pushes - MISSILE.sinks)), from = s.played + reaches(d);
            const swing = (dx * dz > 0 ? 1 : -1) * 14 * (by / MISSILE.shove);
            for (let i = 0; i < 20; i++) {
              const k = 0.0975 * (1 - i / 20.5);
              due.push({ at: from + i * 0.05, run: () => {
                const g = foeById(ctx, id);
                if (g && g.heading !== null) moveFoe(ctx, id, g.x + (dx / flat) * by * k, g.z + (dz / flat) * by * k, (g.heading + swing * k + 360) % 360);
              } });
            }
          }
        }
        // A town in it is hostile from now on (Neighbours 10: it remembers).
        for (const t of ctx.townList) if (Math.hypot(t.x - p.x, t.z - p.z) < MISSILE.town) due.push({ at: s.played + 1, run: () => void wrongTown(ctx, t.id, { x: p.x, z: p.z, grave: true }) });
        const me = her();
        for (const o of shipsSeen(ctx)) {
          if (o.helm || (me && o.craft.ship === Number(me.key) && o.craft.kind === 'submersible') || goneOf(ctx, o.craft as FoeCraft)) continue;
          const d = Math.hypot(o.x - p.x, o.z - p.z, high * 0.7);
          if (d <= MISSILE.sinks) due.push({ at: s.played + reaches(d), run: () => void hurtShip(ctx, o.craft as FoeCraft, 999) });
        }
        ctx.emit('changed', null);
      },
      home() {
        flying = false;
        safe = null;
      },
      get flown() {
        return bag.flown;
      },
      get sunk() {
        return sunk;
      },
      load() {
        const h = her();
        if (h) delete bag.next[h.key];
      },
    };
    return {
      tick() {
        if (!due.length) return false;
        const now = due.filter((d) => d.at <= s.played);
        if (!now.length) return false;
        due = due.filter((d) => d.at > s.played);
        for (const d of now) d.run();
        return true;
      },
      api,
    };
  },
});
