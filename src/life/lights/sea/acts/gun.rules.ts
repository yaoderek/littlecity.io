// The ship's gun (Fighting, order 02a): fired from the helm at a foe in reach off her side. Pure.
//
// The act (./gun.act.ts) tells these rules where she is each frame at the helm (`her`) and asks of each foe
// (src/empire/lights/fighting/foes.ts) how big its ring is now and whether it may be fired at. The ring is
// GUN.wide (radius) when her side first faces the foe and draws tight to GUN.tight over GUN.lay seconds of
// holding it there; every second of a hard turn (hers or the foe's: more than GUN.hard degrees in a second)
// takes a second of that back; losing the bearing or the reach opens it wide again. Fired, each ball is
// GUN.flight seconds in the air and lands anywhere inside the ring, every point as likely
// (`rand(seed, 'gun', …)`), round where the foe will be when it lands; it hits if it lands within the foe's
// hull radius of where the foe then is (the foe's owner is told: `strikeFoe`). A miss is a splash.
//
// Her guns: a shipyard ship's are her kind's (SHIP_WAR.guns: a cog one, a galleon six a side, fired six at a
// click); the first boat has none until one is fitted (`fit`, GUN.price gold, once), only where the shipwrights
// are: lying still at her own pier (order 02c: the shell says where she lies, `offPier` answers).
//
// Its bag (`state.content.gun`): whether the first boat's gun is fitted, and how many shots have been fired
// (so the same seed and moves give the same falls after a load). Reloads and balls in the air are not saved.

import { rand } from '@/core/rand';
import { crippledOf, FOE_HULL, foesOf, strikeFoe, tellHer, type Foe } from '@/empire/lights/fighting/foes';
import { offPier, type Lying, type PierWhy } from '@/empire/lights/fighting/pier';
import { defineRules } from '@/empire/lights/shared/content';
import { SHIP_WAR } from '@/empire/lights/tuning';
import { directionOf } from '@/empire/voyage/sailing';

export const GUN = {
  /** Columns from her (her bow, middle or stern) within which a foe may be fired at. */
  reach: 12,
  /** The gun bears when the foe is more than this many degrees off her bow and off her stern. */
  arc: 35,
  /** The ring's radius (columns) when the gun first bears, and once it is laid. */
  wide: 3.0,
  tight: 0.5,
  /** Seconds of bearing to lay the gun (the ring from wide to tight). */
  lay: 2.0,
  /** A hard turn: her heading or the foe's changing by more than this many degrees in a second. */
  hard: 20,
  /** Seconds a ball is in the air. */
  flight: 0.9,
  /** Seconds to load a gun again. */
  reload: 3.6,
  /** The first boat's gun, fitted at the pier: gold (the Cannon's price, 3.2 minutes of the town's gold at the Flag). */
  price: 250,
  /** Seconds of play after which where she was last told is old (she has left the helm). */
  stale: 0.5,
  /** Seconds a fall stays readable for the drawing. */
  kept: 6,
} as const;

/**
 * The ring's radius at which one ball in two hits a hull of FOE_HULL (a ball lands evenly over the ring:
 * hull² / ring² = 1/2). Orders 04a and 06a fire guns nobody's hand is on at this size.
 */
export const own = FOE_HULL * Math.SQRT2;

/** Half her hull (columns): reach is measured from her bow, her middle or her stern (as ./act.ts does). */
const HALF = 1.5;

export type CraftKind = 'first' | 'skiff' | 'cog' | 'galleon' | 'dinghy';

/** Where she is and what she is, as the act tells it at the helm. */
export interface GunHer {
  x: number;
  z: number;
  heading: number;
  craft: { kind: CraftKind; ship: number | null };
}

/** What may be done at a foe now: fire, wait for the crew, no gun aboard, turn her side to it, or out of reach. */
export type GunState = 'fire' | 'loading' | 'none' | 'side' | 'far';

/** A ball in the air: from her, to where it lands, fired and landing (seconds of play). */
export interface Ball {
  foe: string;
  fromX: number;
  fromZ: number;
  x: number;
  z: number;
  fired: number;
  lands: number;
}

/** Where a ball came down, when, and whether it hit. */
export interface Fall {
  foe: string;
  x: number;
  z: number;
  at: number;
  hit: boolean;
}

export interface GunBag {
  fitted: boolean;
  shots: number;
}

export interface Gun {
  /** The act at the helm: where she is now. */
  her(h: GunHer): void;
  /** The foes afloat now (anywhere). */
  foes(): Foe[];
  /** The ring's radius round this foe now (columns). */
  ring(id: string): number;
  /** What may be done at this foe now. */
  state(id: string): GunState;
  /** Fires at this foe: the guns of the side facing it, one ball each. False: it may not be fired at now. */
  fire(id: string): boolean;
  /** Guns of a side of her craft (the act's craft, or the first boat). */
  guns(craft?: GunHer['craft']): number;
  /** The balls in the air, and the falls of the last few seconds (the drawing's: 02b). */
  readonly balls: readonly Ball[];
  readonly falls: readonly Fall[];
  /** The first boat's gun: its price, whether it is fitted, and fitting it (once, paid in gold, at her own pier). */
  readonly price: number;
  readonly fitted: boolean;
  /** Why the gun cannot be fitted now with her lying so (the tag's word), or null: it can. */
  unfit(lies?: Lying | null): GunUnfit | null;
  fit(lies?: Lying | null): boolean;
}

/** Why not: fitted already, she is not mended, at the helm or away from her own pier, or not the gold. */
export type GunUnfit = 'fitted' | 'unmended' | PierWhy | 'gold';

/** Where ball `i` of shot `shot` lands from the ring's middle, in a ring of radius `r`: any point as likely. */
export function landing(seed: number, shot: number, i: number, r: number): { dx: number; dz: number } {
  const a = rand(seed, 'gun', shot, i, 'a') * Math.PI * 2;
  const d = Math.sqrt(rand(seed, 'gun', shot, i, 'r')) * r;
  return { dx: Math.cos(a) * d, dz: Math.sin(a) * d };
}

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
/** Degrees between two headings, 0 to 180. */
const turnOf = (a: number, b: number): number => {
  const d = (((a - b) % 360) + 540) % 360 - 180;
  return Math.abs(d);
};

export default defineRules<GunBag, Gun>({
  name: 'gun',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    return { fitted: o.fitted === true, shots: Math.max(0, Math.floor(num(o.shots, 0))) };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let her: (GunHer & { at: number }) | null = null;
    /** Seconds each foe's gun has been laid (from 0 to GUN.lay). */
    const held = new Map<string, number>();
    /** Headings over the last second: hers, and each foe's. */
    let herTrail: { t: number; h: number }[] = [];
    const foeTrail = new Map<string, { t: number; h: number }[]>();
    /** Where each foe was last seen, and its way (columns a second). */
    const seen = new Map<string, { x: number; z: number; t: number; vx: number; vz: number }>();
    /** When each gun (craft and side) is loaded again (seconds of play). */
    const loaded = new Map<string, number>();
    let balls: Ball[] = [];
    let falls: Fall[] = [];

    const fresh = (): boolean => her !== null && s.played - her.at <= GUN.stale;
    const afloat = (): Foe[] => foesOf(ctx).filter((f) => f.afloat);
    const foe = (id: string): Foe | undefined => afloat().find((f) => f.id === id);
    const gunsOf = (craft: GunHer['craft']): number => {
      if (crippledOf(ctx, craft)) return 0; // crippled in a duel (order 05a): "No gun" till mended
      if (craft.kind === 'first') return bag.fitted ? 1 : 0;
      if (craft.kind === 'dinghy') return 0;
      const all = SHIP_WAR.guns[craft.kind] ?? 0;
      return all >= 2 ? Math.floor(all / 2) : all;
    };
    const reachOf = (h: GunHer, f: Foe): number => {
      const [fx, fz] = directionOf(h.heading);
      return Math.min(...[-HALF, 0, HALF].map((a) => Math.hypot(f.x - h.x - fx * a, f.z - h.z - fz * a)));
    };
    /** Degrees the foe lies off her bow (0 dead ahead, 180 dead astern), and on which side. */
    const offBow = (h: GunHer, f: Foe): { deg: number; side: 'port' | 'starboard' } => {
      const [fx, fz] = directionOf(h.heading);
      const dx = f.x - h.x, dz = f.z - h.z;
      const d = Math.hypot(dx, dz) || 1;
      const cos = Math.max(-1, Math.min(1, (fx * dx + fz * dz) / d));
      return { deg: (Math.acos(cos) * 180) / Math.PI, side: fx * dz - fz * dx >= 0 ? 'starboard' : 'port' };
    };
    const inReach = (h: GunHer, f: Foe): boolean => reachOf(h, f) <= GUN.reach;
    const bears = (h: GunHer, f: Foe): boolean => {
      const { deg } = offBow(h, f);
      return deg > GUN.arc && deg < 180 - GUN.arc;
    };
    /** Her gun's key: her craft, and the side for a ship with guns on both. */
    const gunKey = (h: GunHer, f: Foe): string => {
      const c = h.craft.kind === 'first' ? 'first' : `${h.craft.kind}-${h.craft.ship ?? 0}`;
      return h.craft.kind === 'galleon' ? `${c}-${offBow(h, f).side}` : c;
    };
    /** Turned hard in the last second: more than GUN.hard degrees between now and a second ago. */
    const hard = (trail: readonly { t: number; h: number }[]): boolean => {
      if (trail.length < 2) return false;
      return turnOf(trail[trail.length - 1]!.h, trail[0]!.h) > GUN.hard;
    };
    const keep = (trail: { t: number; h: number }[], t: number, h: number): { t: number; h: number }[] => {
      trail.push({ t, h });
      // (Keep one sample a second or more old, to measure the whole second against.)
      while (trail.length > 2 && trail[1]!.t <= t - 1) trail.shift();
      return trail;
    };
    const ringOf = (id: string): number => GUN.wide + (GUN.tight - GUN.wide) * Math.min(1, (held.get(id) ?? 0) / GUN.lay);

    function unfit(lies?: Lying | null): GunUnfit | null {
      if (bag.fitted) return 'fitted';
      if (!s.boatRepaired) return 'unmended';
      return offPier(lies) ?? (s.gold < GUN.price ? 'gold' : null);
    }

    function state(id: string): GunState {
      const f = foe(id);
      if (!f || !her || !fresh() || !inReach(her, f)) return 'far';
      if (gunsOf(her.craft) === 0) return 'none';
      if (!bears(her, f)) return 'side';
      if ((loaded.get(gunKey(her, f)) ?? 0) > s.played + 1e-6) return 'loading';
      return 'fire';
    }

    return {
      tick(dt) {
        const t = s.played;
        const foes = afloat();
        const ids = new Set(foes.map((f) => f.id));
        for (const id of [...seen.keys()]) if (!ids.has(id)) [seen, foeTrail, held].forEach((m) => m.delete(id));
        for (const f of foes) {
          const was = seen.get(f.id);
          const gap = was ? t - was.t : 0;
          seen.set(f.id, was && gap > 0 ? { x: f.x, z: f.z, t, vx: (f.x - was.x) / gap, vz: (f.z - was.z) / gap } : { x: f.x, z: f.z, t, vx: was?.vx ?? 0, vz: was?.vz ?? 0 });
          if (f.heading !== null) foeTrail.set(f.id, keep(foeTrail.get(f.id) ?? [], t, f.heading));
        }
        if (fresh()) {
          herTrail = keep(herTrail, t, her!.heading);
          const herHard = hard(herTrail);
          for (const f of foes) {
            if (!inReach(her!, f) || !bears(her!, f)) {
              held.delete(f.id);
              continue;
            }
            const turning = herHard || hard(foeTrail.get(f.id) ?? []);
            held.set(f.id, Math.max(0, Math.min(GUN.lay, (held.get(f.id) ?? 0) + (turning ? -dt : dt))));
          }
        } else {
          held.clear();
          herTrail = [];
        }
        // The balls come down.
        let changed = false;
        const flying: Ball[] = [];
        for (const b of balls) {
          if (b.lands > t) {
            flying.push(b);
            continue;
          }
          const f = foe(b.foe);
          const hit = !!f && Math.hypot(b.x - f.x, b.z - f.z) <= f.r;
          falls.push({ foe: b.foe, x: b.x, z: b.z, at: b.lands, hit });
          if (hit) strikeFoe(ctx, b.foe);
          changed = true;
        }
        balls = flying;
        if (falls.length && falls[0]!.at < t - GUN.kept) falls = falls.filter((f) => f.at >= t - GUN.kept);
        return changed;
      },
      api: {
        her(h) {
          if (![h.x, h.z, h.heading].every(Number.isFinite)) return;
          her = { x: h.x, z: h.z, heading: h.heading, craft: { kind: h.craft?.kind ?? 'first', ship: h.craft?.ship ?? null }, at: s.played };
          tellHer(ctx, her);
        },
        foes: afloat,
        ring: ringOf,
        state,
        fire(id) {
          if (state(id) !== 'fire') return false;
          const f = foe(id)!, h = her!;
          const t = s.played;
          const way = seen.get(id);
          // Round where she will be when the balls come down.
          const cx = f.x + (way?.vx ?? 0) * GUN.flight, cz = f.z + (way?.vz ?? 0) * GUN.flight;
          const r = ringOf(id);
          const n = gunsOf(h.craft);
          for (let i = 0; i < n; i++) {
            const { dx, dz } = landing(seed, bag.shots, i, r);
            balls.push({ foe: id, fromX: h.x, fromZ: h.z, x: cx + dx, z: cz + dz, fired: t, lands: t + GUN.flight });
          }
          bag.shots++;
          loaded.set(gunKey(h, f), t + GUN.reload);
          return true;
        },
        guns: (craft) => gunsOf(craft ?? her?.craft ?? { kind: 'first', ship: null }),
        get balls() {
          return balls;
        },
        get falls() {
          return falls;
        },
        price: GUN.price,
        get fitted() {
          return bag.fitted;
        },
        unfit,
        fit(lies) {
          if (unfit(lies) !== null) return false;
          s.gold -= GUN.price;
          bag.fitted = true;
          ctx.emit('changed', null);
          return true;
        },
      },
    };
  },
});
