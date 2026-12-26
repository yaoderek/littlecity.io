// The sea's steady work (Home 38, Derek 2026-12-25: "there needs to be … exploring rewards and mechanics to get you the gold").
// Three things that are always there again once done, each paying by its water (PAY.jobs), so no trip is for nothing:
//
//   a cargo    a merchant's cog lies off her home pier with a load for a town she has met or a lighthouse she lit. E takes it
//              aboard; off the other end the merchant's boat waits, E unloads it and pays, and a load for home is there
//   a bounty   a named raider in the waters her best ship is made for (../../fighting/foes/warship, by its tier): sunk, it pays
//              its price at once, and some minutes later another is about
//   washed in  a few rafts of wreckage on the way (../../fighting/wreckage), taken by sailing through; others wash in later
//
// Pays once for each: a job is taken from the bag in the same step as it pays. Its bag (`state.content.jobs`): the cargo and
// when the next is offered, the bounty and when the next is about, when the next wreckage washes in, a counter for the chance.
// A broken bag reads empty: she loses an errand, never gold. Pure. Owner: Home (the economy).

import { at, PAY, stageOf, stageWith, waterAt, WATER, type Stage } from '@/empire/lights/sea/pay';
import { rand } from '@/core/rand';
import { hullsOf } from '@/empire/lights/fighting/hulls';
import { stanceOf } from '@/empire/lights/neighbours/towns';
import { defineRules } from '@/empire/lights/shared/content';
import { drawnHullOf } from '@/empire/voyage/sailing';
import { clearWarship, layWarship, warshipOf } from '../../fighting/foes/warship/warship.rules';
import { leaveWreck, wrecksAfloat } from '../../fighting/wreckage/wreckage.rules';
import { joinDeck, type Her } from '../met/deck/deck.rules';
import { bagOf, coin, num, TAU, wet, whole } from '../met/kit/beast';

export const JOBS = {
  /** Seconds of play from a load brought home to the next one offered. */
  cargoAgain: 60,
  /** From a bounty paid to the next raider about. */
  bountyAgain: 240,
  /** From one raft washed in to the next; so many at once; gone after so long if nobody is near. */
  washAgain: 120,
  washed: 3,
  /** Columns from her at which the merchant's boat is hailed. */
  reach: 7,
  /** The nearest a cargo is carried (columns from home). */
  least: 60,
  /** Columns a load is kept from a fort whose nation is not beaten. */
  fort: 75,
  /** Columns round a raider's place it hunts in. */
  waters: 30,
} as const;

/** The raiders' ships' names, in turn (names: the same in every language). */
export const RAIDERS = ['Basilisk', 'Morrigan', 'Vulpina', 'Corvo', 'Medusa', 'Tarasque', 'Lamia', 'Scylla', 'Hydra', 'Belladonna'] as const;

export interface Port {
  /** `home`, a town's id or a lighthouse's. */
  id: string;
  kind: 'home' | 'town' | 'light';
  /** Where the merchant's boat lies off it. */
  x: number;
  z: number;
}
export interface Cargo {
  from: Port;
  to: Port;
  gold: number;
  aboard: boolean;
}
export interface Bounty {
  n: number;
  name: string;
  tier: Stage;
  x: number;
  z: number;
  gold: number;
}
interface JobsBag {
  cargo: Cargo | null;
  nextCargo: number;
  bounty: Bounty | null;
  nextBounty: number;
  nextWash: number;
  n: number;
}
/** Paid just now, for the drawing. */
export interface JobPaid {
  what: 'cargo' | 'bounty';
  gold: number;
  x: number;
  z: number;
  name: string;
}

export interface Jobs {
  readonly cargo: Readonly<Cargo> | null;
  readonly bounty: Readonly<Bounty> | null;
  /** Where the raider lies now (its place, till it moves). */
  raider(): { x: number; z: number } | null;
  /** The merchant's boat now: off the place the cargo is loaded or unloaded at. */
  merchant(): { x: number; z: number; heading: number } | null;
  /** E at the merchant's boat: the load taken aboard, or unloaded and paid. */
  act(): boolean;
  readonly paid: readonly JobPaid[];
  /** A prepared scene: everything due is due now. */
  hurry(): void;
}

/** What a load pays: by how far it goes, and a bigger ship than those waters ask for carries a bigger one. */
export function loadPay(d: number, ship: Stage): number {
  const w = Math.min(ship, waterAt(d) + 1) as Stage, full = w === 1 ? 90 : WATER[w - 2]! + 30;
  return Math.max(5, Math.round((at(PAY.jobs.cargo, w) * Math.min(1, d / full)) / 5) * 5);
}

const portOf = (v: unknown): Port | null => {
  const o = bagOf(v);
  return typeof o.id === 'string' && Number.isFinite(o.x) && Number.isFinite(o.z) && (o.kind === 'home' || o.kind === 'town' || o.kind === 'light') ? { id: o.id, kind: o.kind, x: o.x as number, z: o.z as number } : null;
};
const stage = (v: unknown): Stage => Math.max(1, Math.min(5, whole(v))) as Stage;
const ID = 'bounty';
const [LONG, BEAM] = drawnHullOf('cog');

export default defineRules<JobsBag, Jobs>({
  name: 'jobs',
  read(saved) {
    const o = bagOf(saved), c = bagOf(o.cargo), b = bagOf(o.bounty), from = portOf(c.from), to = portOf(c.to);
    return {
      cargo: from && to ? { from, to, gold: whole(c.gold), aboard: c.aboard === true } : null,
      nextCargo: num(o.nextCargo, 0),
      bounty: Number.isFinite(b.x) && Number.isFinite(b.z) && typeof b.name === 'string' ? { n: whole(b.n), name: b.name, tier: stage(b.tier), x: b.x as number, z: b.z as number, gold: whole(b.gold) } : null,
      nextBounty: num(o.nextBounty, 0),
      nextWash: num(o.nextWash, 0),
      n: whole(o.n),
    };
  },
  install({ ctx, bag, seed }) {
    const s = ctx.s;
    let her: Her | null = null;
    let paid: JobPaid[] = [];
    let look = 0;

    /** Open water off (x, z), `least` to `most` columns out, the nearest first, clear of every hull. */
    const off = (x: number, z: number, least: number, most: number): { x: number; z: number } | null => {
      const hulls = hullsOf(ctx);
      for (let r = least; r <= most; r += 3)
        for (let i = 0; i < 16; i++) {
          const px = x + Math.sin((i / 16) * TAU) * r, pz = z + Math.cos((i / 16) * TAU) * r;
          if (wet(ctx, px, pz, 5) && !s.forts.some((f) => !s.nations[f.id]?.beaten && Math.hypot(f.x - px, f.z - pz) < JOBS.fort) && !hulls.some((h) => Math.hypot(h.x - px, h.z - pz) < 6)) return { x: px, z: pz };
        }
      return null;
    };
    /** Every place a load may go to: a town she has met that is not wary, a lighthouse lit; how far each lies from home. */
    const places = (home: { x: number; z: number }): { id: string; kind: 'town' | 'light'; x: number; z: number; d: number }[] => {
      const out: { id: string; kind: 'town' | 'light'; x: number; z: number; d: number }[] = [];
      for (const t of ctx.townList) {
        const q = ctx.townOf(t.id);
        if (q.joined || (q.met && stanceOf(q.standing) !== 'wary')) out.push({ id: t.id, kind: 'town', x: t.x, z: t.z, d: 0 });
      }
      for (const l of ctx.lighthouseList()) if (ctx.lighthouseLit(l.id)) out.push({ id: l.id, kind: 'light', x: l.off.x, z: l.off.z, d: 0 });
      for (const p of out) p.d = Math.hypot(p.x - home.x, p.z - home.z);
      return out;
    };
    const mine = (): Stage => stageWith(s.ships);
    const offer = (h: Readonly<Her>): boolean => {
      const all = places(h.home).filter((p) => p.d >= JOBS.least);
      const best = Math.max(0, ...all.map((p) => waterAt(p.d)).filter((w) => w <= mine()));
      const can = all.filter((p) => waterAt(p.d) === best);
      if (!can.length) return false;
      const k = bag.n++, first = Math.floor(rand(seed, 'jobs-to', k) * can.length);
      const lies = off(h.home.x, h.home.z, 13, 40);
      for (let i = 0; i < can.length && lies; i++) {
        const p = can[(first + i) % can.length]!, there = off(p.x, p.z, p.kind === 'light' ? 0 : 6, 60);
        if (!there) continue;
        bag.cargo = { from: { id: 'home', kind: 'home', ...lies }, to: { id: p.id, kind: p.kind, ...there }, gold: loadPay(p.d, mine()), aboard: false };
        return true;
      }
      return false;
    };
    const about = (h: Readonly<Her>): boolean => {
      const tier = mine();
      if (tier < 2) return false;
      const from = WATER[tier - 2]! + 12, wide = (WATER[tier - 1] ?? WATER[3] + 170) - from - 12, known = places(h.home);
      let best: { x: number; z: number; d: number } | null = null;
      const k = bag.n++;
      for (let i = 0; i < 40; i++) {
        const a = rand(seed, 'jobs-raider', k, i) * TAU, r = from + rand(seed, 'jobs-raider-r', k, i) * wide;
        const x = (s.fire.x ?? h.home.x) + Math.sin(a) * r, z = (s.fire.z ?? h.home.z) + Math.cos(a) * r;
        if (Math.hypot(x - h.x, z - h.z) < 60 || !wet(ctx, x, z, 9) || ctx.lighthouseList().some((l) => Math.hypot(l.x - x, l.z - z) < 24)) continue;
        // (Nearest to somewhere she knows: on her way, not in the far dark.)
        const d = Math.min(...known.map((p) => Math.hypot(p.x - x, p.z - z)), 1e4);
        if (!best || d < best.d) best = { x, z, d };
      }
      if (!best) return false;
      bag.bounty = { n: k, name: RAIDERS[k % RAIDERS.length]!, tier, x: best.x, z: best.z, gold: at(PAY.jobs.bounty, tier) };
      lay();
      return true;
    };
    const lay = (): void => {
      const b = bag.bounty!;
      layWarship(ctx, ID, b.x, b.z, rand(seed, 'jobs-heading', b.n) * 360, { x: b.x, z: b.z, r: JOBS.waters }, b.tier);
    };
    /** A raft of wreckage on the way to where the cargo goes, or anywhere in the waters her ships are for. */
    const wash = (h: Readonly<Her>): boolean => {
      const k = bag.n++, to = bag.cargo ? (bag.cargo.to.id === 'home' ? bag.cargo.from : bag.cargo.to) : null, most = (WATER[mine() - 1] ?? WATER[3] + 150) - 10;
      for (let i = 0; i < 24; i++) {
        const u = rand(seed, 'jobs-wash', k, i), v = rand(seed, 'jobs-wash-v', k, i);
        const x = to ? h.home.x + (to.x - h.home.x) * (0.25 + 0.7 * u) + (v - 0.5) * 36 : h.home.x + Math.sin(v * TAU) * (50 + u * (most - 50));
        const z = to ? h.home.z + (to.z - h.home.z) * (0.25 + 0.7 * u) + (rand(seed, 'jobs-wash-w', k, i) - 0.5) * 36 : h.home.z + Math.cos(v * TAU) * (50 + u * (most - 50));
        if (Math.hypot(x - h.x, z - h.z) < 40 || Math.hypot(x - h.home.x, z - h.home.z) < 45 || !wet(ctx, x, z, 2)) continue;
        return !!leaveWreck(ctx, x, z, { gold: at(PAY.jobs.washed, stageOf(s, x, z)), blocks: 0 }, 'washed');
      }
      return false;
    };
    const merchant = (): { x: number; z: number; heading: number } | null => {
      const c = bag.cargo;
      if (!c) return null;
      const p = c.aboard ? c.to : c.from;
      return { x: p.x, z: p.z, heading: (rand(seed, 'jobs-lies', p.id) * 360) | 0 };
    };
    const pay = (what: JobPaid['what'], gold: number, x: number, z: number, name: string): void => {
      coin(ctx, x, z, gold);
      paid = [...paid.slice(-4), { what, gold, x, z, name }];
      ctx.emit('changed', null);
    };

    // The merchant's boat is a hull like any on the water, and nobody's enemy.
    ctx.claimFoes(
      'jobs',
      () => {
        const m = merchant();
        return m ? [{ id: 'jobs-merchant', x: m.x, z: m.z, r: BEAM / 2, hits: 99, taken: 0, afloat: true, heading: m.heading, long: LONG, beam: BEAM, town: 'merchant' }] : [];
      },
      () => undefined,
    );
    joinDeck(ctx, {
      name: 'jobs',
      own: true,
      begin: () => undefined,
      step: () => false,
      cut: () => undefined,
      always(dt, h) {
        her = h;
        const now = s.played, b = bag.bounty, w = b ? warshipOf(ctx, ID) : null;
        if (b && w?.sunk) {
          bag.bounty = null;
          bag.nextBounty = now + JOBS.bountyAgain; // (she goes under as she is; the next is laid in her place)
          pay('bounty', b.gold, w.x, w.z, b.name);
        } else if (b && !w) lay();
        // (What follows looks over the water: once a second is enough.)
        look -= dt;
        if (look > 0 || ctx.resting()) return;
        look = 1;
        const c = bag.cargo;
        // She came home without the load that waits elsewhere: there is one here.
        if (c && !c.aboard && c.from.kind !== 'home' && h.docked) [bag.cargo, bag.nextCargo] = [null, now];
        if (!bag.cargo && now >= bag.nextCargo && !offer(h)) bag.nextCargo = now + 20;
        // A bigger ship: a bigger raider, unless she is after this one now.
        if (b && !w?.taken && b.tier < mine() && Math.hypot(b.x - h.x, b.z - h.z) > 90) {
          clearWarship(ctx, ID);
          [bag.bounty, bag.nextBounty] = [null, now];
        }
        if (!bag.bounty && now >= bag.nextBounty && !about(h)) bag.nextBounty = now + 20;
        if (now >= bag.nextWash && places(h.home).length && wrecksAfloat(ctx).filter((q) => q.from === 'washed').length < JOBS.washed) bag.nextWash = now + (wash(h) ? (bag.nextWash > 0 ? JOBS.washAgain : 5) : 15);
      },
    });

    return {
      tick: () => false,
      api: {
        get cargo() {
          return bag.cargo;
        },
        get bounty() {
          return bag.bounty;
        },
        raider: () => (bag.bounty ? (warshipOf(ctx, ID) ?? bag.bounty) : null),
        merchant,
        act() {
          const c = bag.cargo, m = merchant();
          if (!c || !m || !her || Math.hypot(her.x - m.x, her.z - m.z) > JOBS.reach + 5) return false;
          if (!c.aboard) {
            c.aboard = true;
            ctx.emit('changed', null);
            return true;
          }
          bag.cargo = c.to.kind === 'home' ? null : { from: c.to, to: { ...c.from }, gold: c.gold, aboard: false };
          bag.nextCargo = s.played + JOBS.cargoAgain;
          pay('cargo', c.gold, m.x, m.z, c.to.id);
          return true;
        },
        get paid() {
          return paid;
        },
        hurry() {
          bag.nextCargo = bag.nextBounty = bag.nextWash = look = 0;
        },
      },
    };
  },
});
