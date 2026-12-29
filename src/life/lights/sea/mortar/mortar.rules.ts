// The mortar (Sea 29, the Shop's last item): one great shell, a long reload, a small nuke where it lands. Pure.
//
// Fitted to a frigate or a galleon (src/empire/lights/sea/gear.ts), it is fired from her helm by her own hand: C, then
// a click at the point her view looks at (the mortar's big circle there: ./mortar.show.ts). The shell is lobbed
// high and lands MORTAR.flight seconds later; there:
//   - every foe whose hull touches the blast's circle (MORTAR.radius) is badly hurt, the nearer the worse (a foe ashore only by a shell come
//     down on the land or blocks, never one into the sea below it): `shellHurts` where the shell comes down, falling to
//     MORTAR.hurt.edge of that at the circle's edge. (Fighting 47: Derek, "a little too strong, can one-tap the
//     Harpooners, same with the Iron Fleet".) It grows with the root of the ship: a boat goes down, a frigate takes three,
//     an ironclad six; nothing bigger than a boat ever goes down from whole (a monster or a great fight's part:
//     MORTAR.boss of its hits, once a shell);
//   - a ship of her own in it is hurt too (MORTAR.own hits): it is a bomb, not a friend;
//   - what stands there is blasted with the Free game's own blast at MORTAR.power (the nuke is 7, a cannonball 1.5):
//     the drawing makes it, with a small mushroom of the nuke's own smoke over it.
// Then it loads again for MORTAR.reload seconds of play (saved by ship, so a reload is never skipped by leaving the
// helm). Reach: MORTAR.min to MORTAR.reach columns from her middle; past it the point is held at the reach.
//
// Its bag (`state.content.mortar`): when each ship's mortar is loaded again (seconds of play), and shells fired.

import { CELL_H, key, SEA_Y, SIZE_Y } from '@/core/grid';
import { atHelmOf, blowFoe, foesOf, goneOf, shipsSeen, type Foe, type FoeCraft } from '@/empire/lights/fighting/foes';
import { shotLanded } from '@/empire/lights/neighbours/memory';
import { fitted } from '@/empire/lights/sea/gear';
import { craftUpKey } from '@/empire/lights/sea/upgrades';
import { defineRules } from '@/empire/lights/shared/content';
import type { Ctx } from '@/empire/lights/shared/context';
import { directionOf, drawnHullOf } from '@/empire/voyage/sailing';
import { solidTop } from '../../fighting/blast/solid';
import { meetsDome, strikeDome } from '../../fighting/blast/shield';
import { hurtShip } from '../../fighting/duel/duel.rules';
import { GATE } from '../../fighting/last-battle/gate';

export const MORTAR = {
  /** Seconds of play to load it again. (Fighting 23: Derek, 2026-12-19, "the mortar reload is too long": 75 to 30.) */
  reload: 30,
  /** Columns from her middle it reaches, at most and at least. */
  reach: 30,
  min: 6,
  /** The blast's circle on the water (columns): every hull touching it is hurt. */
  radius: 7.5,
  /** Seconds the shell is in the air (and a little more a column). */
  flight: 1.3,
  flightPer: 0.03,
  /**
   * A foe in it loses `root` times the root of its hits, at the most `most` of them but a `boat`'s (so many hits or fewer: all of
   * them), and `edge` of that at the circle's edge; a monster `boss` of its hits; a gun up on a tower takes `gun` strikes;
   * a ship of her own within `near` takes `own`.
   */
  hurt: { root: 3.3, most: 0.5, boat: 10, edge: 0.5 },
  boss: { middle: 0.15, edge: 0.08 },
  gun: 20,
  own: 3,
  near: 4.5,
  /** The blast on blocks (the Free bomb 1, a cannonball 1.5, the nuke 7). */
  power: 3.5,
  /** Seconds a fall is kept for the drawing. */
  kept: 8,
} as const;

export interface MortarBag {
  /** When each ship's mortar is loaded again (by her key: `'first'` or her id), seconds of play. */
  next: Record<string, number>;
  shells: number;
}

/** A shell in the air: from her, to where it lands; fired and landing (seconds of play). */
export interface Shell {
  n: number;
  fromX: number;
  fromZ: number;
  x: number;
  z: number;
  fired: number;
  lands: number;
  /** (Fighting 52) It bursts on the last ring's shield: when, and where. */
  bursts?: { at: number; x: number; y: number; z: number };
}
/** The shell's place `u` of the way from the mortar to where it lands: a high arc. Pure. */
export function shellAt(from: { x: number; z: number }, to: { x: number; z: number }, u: number): [number, number, number] {
  const d = Math.hypot(to.x - from.x, to.z - from.z), high = 2 + d * 0.32;
  return [from.x + (to.x - from.x) * u, SEA_Y + 1 + (0.05 - 1) * u + 4 * u * (1 - u) * high, from.z + (to.z - from.z) * u];
}

/** Where a shell came down: when, the height of what stood there (world units; left out: the sea), what it struck. */
export interface ShellFall {
  n: number;
  x: number;
  z: number;
  at: number;
  y?: number;
  /** Foes it hurt (their ids), and ships of her own (by craft key). */
  foes: string[];
  own: string[];
  /** (Lighthouses 11) It came down on a lighthouse's tower: it bursts on it, and breaks no blocks (the tower: ../../lighthouses/towers.show.ts). */
  stone?: true;
  /** (Fighting 52) It burst up on the last ring's shield, and touched nothing. */
  shield?: true;
}

export interface MortarAim {
  x: number;
  z: number;
  /** Held at the reach (the point was further). */
  held: boolean;
  /** Too near her to lob at. */
  near: boolean;
  /** Seconds until loaded (0: loaded), and the share loaded (0 to 1). */
  wait: number;
  loaded: number;
}

export interface Mortar {
  /** The ship at the helm has a mortar fitted. */
  armed(): boolean;
  /** Her mortar's circle where she points (held to its reach), and its load; null: no mortar at the helm. */
  aim(p: { x: number; z: number }): MortarAim | null;
  /** Fires at the point (as `aim` holds it). False: no mortar, not loaded, or too near. */
  fire(p: { x: number; z: number }): boolean;
  readonly shells: readonly Shell[];
  readonly falls: readonly ShellFall[];
  /** Seconds of play now (the drawing poses the shells by it). */
  readonly now: number;
  /** (A prepared scene) Loads the mortar of the ship at the helm now. */
  load(): void;
}

/** A monster, or a part of a great fight: no shell takes most of it. */
const bossy = (f: Foe): boolean => f.owner === 'kraken' || f.owner === 'serpent' || f.owner === 'sirens' || f.owner === 'angler' || f.owner.startsWith('fight-');

const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);

/** (Fighting 47) What a shell takes of a foe of so many hits, `off` of the way from the blast's middle to its edge. */
export function shellHurts(hits: number, off: number, boss = false): number {
  const { root, most, boat, edge } = MORTAR.hurt;
  if (boss) return Math.max(1, Math.ceil(hits * (MORTAR.boss.middle + (MORTAR.boss.edge - MORTAR.boss.middle) * off)));
  const whole = hits <= boat ? hits : Math.min(hits * most, root * Math.sqrt(hits));
  return Math.max(1, Math.round(whole * (1 + (edge - 1) * off)));
}

/** (Fighting 41) What a shell does where it comes down: the mortar's, and the glider's bombs (../glider). */
export function shellBursts(ctx: Ctx, sh: Pick<Shell, 'n' | 'x' | 'z' | 'lands'> & { bomb?: true }): ShellFall {
  /** Columns from a point to a hull: to its rectangle where it has one, else to its radius. */
  const away = (f: { x: number; z: number; r: number; heading?: number | null; long?: number; beam?: number }, c: { x: number; z: number }): number => {
    const dx = c.x - f.x, dz = c.z - f.z;
    if (f.long && f.beam && f.heading !== null && f.heading !== undefined) {
      const [fx, fz] = directionOf(f.heading);
      const along = Math.max(0, Math.abs(dx * fx + dz * fz) - f.long / 2), across = Math.max(0, Math.abs(dz * fx - dx * fz) - f.beam / 2);
      return Math.hypot(along, across);
    }
    return Math.max(0, Math.hypot(dx, dz) - f.r);
  };
  /** What stands at a column: the top of its highest block or the land (world units), or undefined: the sea. */
  const standsAt = (x: number, z: number): number | undefined => {
    const drawn = solidTop(x, z);
    if (drawn !== null) return drawn;
    const cx = Math.floor(x), cz = Math.floor(z);
    const land = ctx.ground?.(cx, cz) ?? 0;
    const w = ctx.world;
    if (w) for (let cy = SIZE_Y - 1; cy >= Math.max(0, land); cy--) if (w.blocks.has(key(cx, cy, cz))) return (cy + 1) * CELL_H;
    return land > 0 ? land * CELL_H : undefined;
  };
  const c = { x: sh.x, z: sh.z, r: MORTAR.radius };
  const hurt: string[] = [];
  const y = standsAt(sh.x, sh.z);
  /** Monsters it has hurt: one is many foes (a head, its loops), and takes one blow a shell. */
  const once = new Set<string>();
  const near = [...(foesOf(ctx) as Foe[])].map((f) => ({ f, d: away(f, c) })).sort((a, b) => a.d - b.d);
  for (const { f, d } of near) {
    // (A foe ashore, a gun on a tower, is hurt only by a shell come down on the land or the blocks it stands on, not
    // by one into the sea at the cliff's foot.)
    if (!f.afloat && (y === undefined || Math.hypot(f.x - c.x, f.z - c.z) > c.r)) continue;
    if (d > c.r) continue;
    if (f.owner === 'serpent' || f.owner === 'angler') {
      if (once.has(f.owner)) continue;
      once.add(f.owner);
    }
    // (Fighting 52) A gate of the last ring takes so many shells, whatever fires them; what lets it down is for a bomb laid on its crown.
    if (f.owner === GATE.owner) {
      if (!GATE.takes(f.id, y, sh.bomb === true)) continue;
      blowFoe(ctx, f.id, sh.bomb && f.id.startsWith(GATE.winch) ? f.hits : Math.ceil(f.hits / GATE.shells));
      hurt.push(f.id);
      continue;
    }
    const n = f.owner === 'wonder-guns' ? MORTAR.gun : shellHurts(f.hits, d / c.r, bossy(f));
    blowFoe(ctx, f.id, n);
    hurt.push(f.id);
  }
  const own: string[] = [];
  for (const o of shipsSeen(ctx)) {
    if (goneOf(ctx, o.craft as FoeCraft)) continue;
    const [long, beam] = drawnHullOf(o.craft.kind as Parameters<typeof drawnHullOf>[0]);
    if (away({ x: o.x, z: o.z, r: beam / 2, heading: o.heading, long, beam }, c) > MORTAR.near) continue;
    hurtShip(ctx, o.craft as FoeCraft, MORTAR.own);
    own.push(o.key);
  }
  const stone = solidTop(sh.x, sh.z) !== null;
  shotLanded(ctx, sh.x, sh.z, { block: y !== undefined && !stone });
  return { n: sh.n, x: sh.x, z: sh.z, at: sh.lands, ...(y === undefined ? {} : { y: Math.max(SEA_Y, y) }), foes: hurt, own, ...(stone ? { stone } : {}) };
}

export default defineRules<MortarBag, Mortar>({
  name: 'mortar',
  read(saved) {
    const o = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
    const next: Record<string, number> = {};
    const n = o.next && typeof o.next === 'object' && !Array.isArray(o.next) ? (o.next as Record<string, unknown>) : {};
    for (const [k, v] of Object.entries(n)) if (/^(first|\d+)$/.test(k) && typeof v === 'number' && Number.isFinite(v)) next[k] = v;
    return { next, shells: Math.max(0, Math.floor(num(o.shells, 0))) };
  },
  install({ ctx, bag }) {
    const s = ctx.s;
    let shells: Shell[] = [];
    let falls: ShellFall[] = [];
    /** Her at the helm with a mortar fitted (her key), or null. */
    const armedHer = () => {
      const h = atHelmOf(ctx);
      if (!h?.craft) return null;
      const k = craftUpKey(h.craft);
      if (k === null || goneOf(ctx, h.craft) || !fitted(s.content.shop, k, 'mortar')) return null;
      return { ...h, key: k };
    };
    const aimOf = (p: { x: number; z: number }): (MortarAim & { key: string; from: { x: number; z: number }; d: number }) | null => {
      const h = armedHer();
      if (!h || !p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
      let dx = p.x - h.x, dz = p.z - h.z;
      const d0 = Math.hypot(dx, dz);
      const held = d0 > MORTAR.reach;
      if (held) [dx, dz] = [(dx * MORTAR.reach) / d0, (dz * MORTAR.reach) / d0];
      const d = Math.min(d0, MORTAR.reach);
      const wait = Math.max(0, (bag.next[h.key] ?? 0) - s.played);
      return { x: h.x + dx, z: h.z + dz, held, near: d < MORTAR.min, wait, loaded: 1 - Math.min(1, wait / MORTAR.reload), key: h.key, from: { x: h.x, z: h.z }, d };
    };
    const land = (sh: Shell): ShellFall => shellBursts(ctx, sh);
    const api: Mortar = {
      armed: () => armedHer() !== null,
      aim(p) {
        const a = aimOf(p);
        return a && { x: a.x, z: a.z, held: a.held, near: a.near, wait: a.wait, loaded: a.loaded };
      },
      fire(p) {
        const a = aimOf(p);
        if (!a || a.near || a.wait > 1e-6) return false;
        const t = s.played;
        const air = MORTAR.flight + MORTAR.flightPer * a.d, met = meetsDome((u) => shellAt(a.from, a, u));
        shells.push({ n: bag.shells++, fromX: a.from.x, fromZ: a.from.z, x: a.x, z: a.z, fired: t, lands: t + air, ...(met ? { bursts: { at: t + air * met.u, x: met.x, y: met.y, z: met.z } } : {}) });
        bag.next[a.key] = t + MORTAR.reload;
        ctx.emit('changed', null);
        return true;
      },
      get shells() {
        return shells;
      },
      get falls() {
        return falls;
      },
      get now() {
        return s.played;
      },
      load() {
        const h = armedHer();
        if (h) delete bag.next[h.key];
      },
    };
    return {
      tick() {
        const t = s.played;
        let changed = false;
        if (shells.length) {
          const flying: Shell[] = [];
          for (const sh of shells) {
            if ((sh.bursts?.at ?? sh.lands) > t) flying.push(sh);
            else if (sh.bursts) {
              strikeDome(sh.bursts, 0.5);
              falls.push({ n: sh.n, ...sh.bursts, foes: [], own: [], stone: true, shield: true });
              changed = true;
            }
            else {
              falls.push(land(sh));
              changed = true;
            }
          }
          shells = flying;
        }
        if (falls.length && falls[0]!.at < t - MORTAR.kept) falls = falls.filter((f) => f.at >= t - MORTAR.kept);
        return changed;
      },
      api,
    };
  },
});
