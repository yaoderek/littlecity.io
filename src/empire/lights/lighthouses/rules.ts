// The chain of lighthouses' rules (docs/studio/areas/lighthouses.md, "The chain"; order 02). Owner: Lighthouses.
//
// The world places ten dead lighthouses and the Great one (src/world/big/lighthouses.ts); the shell hands them over
// with `setLighthouses` at boot (not saved: the world gives them back). Each is lit (relit, or a fort whose nation
// is beaten), contested (its taking begun, `s.chain.begun`) or dead. The chase runs by number: the next is the
// lowest of 1 to 10 not lit, then the Great one once all ten are; each has its own price in gold (CHAIN.gold).
// Sea's relight asks here what one costs and whether it may be bought at all (a fort never; the Great one last).
//
// With no lighthouses handed over (a test's finds), every find of kind beacon is one: 'beacon' is 1, 'beacon-<n>'
// is n, 'great' the Great one, and any other takes the next free number in the order given.
//
// The price being paid (order 03). A lighthouse's own folder claims its number (`ctx.claimLighthouse`, claim.ts):
// its gold, what must be carried out to it, its guard (`ready`) and its gift. A number nobody claims is plain
// (CHAIN's gold and carried things, CHAIN.plainGift blocks). Carried things go aboard a boatload at a time
// (`load`, s.chain.aboard), are set down at the lighthouse (`carryUp`, s.chain.given: never lost) and the gold
// is taken last and whole by Sea's relight, which asks `relightBlock` first and calls `lighthouseRelit` after:
// the gift comes home there, once. If her hull founders with a load aboard, the load lies in the sunk record's
// `hold` and comes back aboard when she is afloat (worked out on the chain's next call: `settle`).

import { key } from '@/core/grid';
import { greatLighthouseReach } from '../../light';
import type { Carried, Empire, LighthousePlace, NationId, RelightBlock } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { LIT_WATER } from '../sea/tuning';
import type { LighthouseClaim, LighthouseHandle } from './claim';
import { CARRIED, newAboard } from './state';
import { CARGO, CHAIN, GREAT } from './tuning';
import { neighboursBag } from '../neighbours/bag';

/**
 * Why a boatload will not go aboard now (`chainLoading(e).loadWhy`): not a carried thing; the towns' hold has a load
 * in it (Neighbours 02b: land it first, `chain.hold-full`); her load lies sunk; another craft carries; no craft to
 * load (not mended, sunk, or building); she has a trip's worth aboard; nothing more owed; no gold for oil; no blocks.
 */
export type LoadWhy = 'cargo' | 'hold' | 'sunk' | 'carrying' | 'craft' | 'full' | 'owed' | 'gold' | 'blocks';

/** The chain's part of the Empire its type does not name yet: `chainLoading(empire)`. */
export interface ChainLoading {
  /** Why `load(what, craft)` would load nothing now, or null (it would load). */
  loadWhy(what: Carried, craft?: 'first' | number): LoadWhy | null;
}

/** The chain's loading part of an empire made by createEmpire. */
export function chainLoading(e: Empire): ChainLoading {
  return e as unknown as ChainLoading;
}

/** The claims made in this empire, by number (made by content in install, read by the chain's calls). */
const claimsOf = new WeakMap<Ctx, Map<number, LighthouseClaim>>();
const claims = (ctx: Ctx): Map<number, LighthouseClaim> => {
  let m = claimsOf.get(ctx);
  if (!m) claimsOf.set(ctx, (m = new Map()));
  return m;
};

export function installLighthouses(ctx: Ctx): void {
  const s = ctx.s;
  let placed: LighthousePlace[] | null = null;

  /** The lighthouses, by number: those handed over, else the beacon finds. */
  function lighthouseList(): readonly LighthousePlace[] {
    if (placed) return placed;
    const beacons = [...ctx.findsById.values()].filter((f) => f.kind === 'beacon');
    const own = (id: string): number | null => (id === 'beacon' ? 1 : id === GREAT.id ? GREAT.n : /^beacon-\d+$/.test(id) ? Number(id.slice(7)) : null);
    const taken = new Set(beacons.map((f) => own(f.id)).filter((n): n is number => n !== null));
    let next = 1;
    const out = beacons.map((f): LighthousePlace => {
      let n = own(f.id);
      if (n === null) {
        while (taken.has(next) || next === GREAT.n) next++;
        taken.add(next);
        n = next;
      }
      return { n, id: f.id, x: f.x, z: f.z, kind: n === GREAT.n ? 'great' : 'headland', off: { x: f.x, z: f.z } };
    });
    return out.sort((a, b) => a.n - b.n);
  }
  /** The world's chain; an empty list (an older plan) leaves the beacon finds as the chain. */
  function setLighthouseList(list: readonly LighthousePlace[]): void {
    placed = !list.length ? null : list.map((l) => ({ n: l.n, id: l.id, x: l.x, z: l.z, kind: l.kind, off: { x: l.off.x, z: l.off.z } })).sort((a, b) => a.n - b.n);
  }
  const placeOf = (id: string): LighthousePlace | null => lighthouseList().find((l) => l.id === id) ?? null;

  /** Lit: relit, or a fort whose nation is beaten. */
  function lighthouseLit(id: string): boolean {
    if (s.relit.some((r) => r.id === id)) return true;
    const l = placeOf(id);
    return !!l && l.kind === 'fort' && !!s.nations[l.id.replace(/^fort:/, '') as NationId]?.beaten;
  }
  /** The next to chase: the lowest of 1 to 10 not lit; with all of them lit the Great one; with that lit, none. */
  function lighthouseNext(): LighthousePlace | null {
    const all = lighthouseList();
    return all.find((l) => l.n !== GREAT.n && !lighthouseLit(l.id)) ?? all.find((l) => l.n === GREAT.n && !lighthouseLit(l.id)) ?? null;
  }
  const claimed = claims(ctx);
  const claimOf = (id: string): LighthouseClaim | null => {
    const l = placeOf(id);
    return l ? claimed.get(l.n) ?? null : null;
  };
  /** What relighting one costs (0 for a fort, won by beating them); null if it is none of the chain. */
  function lighthouseGold(id: string): number | null {
    const l = placeOf(id);
    if (!l) return null;
    if (l.kind === 'fort') return 0;
    const c = claimed.get(l.n);
    if (c) return Math.max(0, c.gold);
    if (l.n === GREAT.n) return CHAIN.great;
    if (l.n === 6) return CHAIN.six;
    return CHAIN.gold[Math.min(CHAIN.gold.length, Math.max(1, l.n)) - 1]!;
  }
  /** Why one cannot be bought whatever the gold: a fort (beat its nation), or the Great one before all ten are lit. */
  function lighthouseRefuses(id: string): 'fort' | 'great' | null {
    const l = placeOf(id);
    if (!l) return null;
    if (l.kind === 'fort') return 'fort';
    if (l.n === GREAT.n && lighthouseList().some((o) => o.n !== GREAT.n && !lighthouseLit(o.id))) return 'great';
    return null;
  }
  /** A lit lighthouse's great light and lit water: the Great one's clear the whole map. */
  function lighthouseReach(id: string): { light: number; water: number } | null {
    if (placeOf(id)?.n === GREAT.n || id === GREAT.id) return { light: greatLighthouseReach(CHAIN.map), water: Math.ceil(Math.hypot(CHAIN.map, CHAIN.map)) };
    const ground = claimOf(id)?.ground;
    return typeof ground === 'number' && ground > 0 ? { light: ground, water: LIT_WATER } : null;
  }

  // ── The price being paid (order 03) ──
  /** Its carried price: the claim's, else CHAIN's for its number (a fort and the Great one, unclaimed: none). */
  function carriedOf(id: string): readonly { what: Carried; count: number }[] {
    const l = placeOf(id);
    if (!l) return [];
    const c = claimed.get(l.n);
    if (c) return c.carried ?? [];
    return l.kind === 'fort' || l.n === GREAT.n ? [] : CHAIN.carried[l.n] ?? [];
  }
  const wants = (id: string, what: Carried): number => carriedOf(id).reduce((n, c) => n + (c.what === what ? Math.max(0, Math.floor(c.count)) : 0), 0);
  const givenAt = (id: string, what: Carried): number => s.chain.given[id]?.[what] ?? 0;
  /** What it still wants carried, each kind its price has (lit: nothing). */
  function owedAt(id: string): Partial<Record<Carried, number>> {
    const out: Partial<Record<Carried, number>> = {};
    if (lighthouseLit(id)) return out;
    for (const what of CARRIED) {
      const w = wants(id, what);
      if (w > 0) out[what] = Math.max(0, w - givenAt(id, what));
    }
    return out;
  }
  function begin(id: string): void {
    if (lighthouseLit(id) || s.chain.begun.includes(id)) return;
    s.chain.begun.push(id);
    ctx.emit('changed', null);
  }
  function relightBlock(id: string): RelightBlock | null {
    const l = placeOf(id);
    if (!l) return null;
    const refused = lighthouseRefuses(id);
    if (refused === 'great') return 'asleep';
    if (refused === 'fort') return 'fort';
    const c = claimed.get(l.n);
    if (c?.ready && !c.ready()) return 'guarded';
    if (Object.values(owedAt(id)).some((n) => n > 0)) return 'owed';
    if (s.gold < (lighthouseGold(id) ?? 0)) return 'gold';
    return null;
  }
  /** Just relit by Sea's relight: its gift, once (a claim's own; a plain one's blocks). */
  function lighthouseRelit(id: string): void {
    const l = placeOf(id);
    if (!l) return;
    const c = claimed.get(l.n);
    if (c) c.gift();
    else ctx.addBlocks(CHAIN.plainGift, key(l.x, 0, l.z), 'lighthouse');
    ctx.emit('lighthouseGift', { id, name: c?.name ?? id });
  }
  function claimLighthouse(claim: LighthouseClaim): LighthouseHandle {
    const other = claimed.get(claim.n);
    if (other) throw new Error(`two lighthouses claim number ${claim.n}: '${other.name}' and '${claim.name}'`);
    claimed.set(claim.n, claim);
    const idOf = (): string | null => lighthouseList().find((l) => l.n === claim.n)?.id ?? null;
    return {
      get place() {
        const l = lighthouseList().find((p) => p.n === claim.n);
        return l ? { ...l, off: { ...l.off } } : null;
      },
      state() {
        const id = idOf();
        return id === null ? 'dead' : lighthouseLit(id) ? 'lit' : s.chain.begun.includes(id) ? 'contested' : 'dead';
      },
      given(what) {
        const id = idOf();
        return id === null ? 0 : givenAt(id, what);
      },
      begin() {
        const id = idOf();
        if (id !== null) begin(id);
      },
    };
  }
  Object.assign(ctx, { lighthouseList, setLighthouseList, lighthouseLit, lighthouseNext, lighthouseGold, lighthouseRefuses, lighthouseReach, claimLighthouse, relightBlock, lighthouseRelit });

  // Used by the Empire's calls below (not other areas').
  chainOf.set(ctx, { owedAt, wants, givenAt, begin });
}

const chainOf = new WeakMap<
  Ctx,
  {
    owedAt(id: string): Partial<Record<Carried, number>>;
    wants(id: string, what: Carried): number;
    givenAt(id: string, what: Carried): number;
    begin(id: string): void;
  }
>();

export function lighthousesApi(ctx: Ctx): Partial<Empire> & ChainLoading {
  const s = ctx.s;
  const chain = chainOf.get(ctx)!;
  /** A craft's kind if she may load now: the first boat mended and not lying sunk; a ship launched. */
  const kindOf = (craft: 'first' | number): keyof typeof CARGO.oil.trip | null => {
    if (craft === 'first') return s.boatRepaired && !s.sea.sunk.some((h) => h.kind === 'first' && h.ship === null) ? 'first' : null;
    const sh = s.ships.find((x) => x.id === craft);
    return sh && sh.state !== 'building' ? sh.kind : null;
  };
  /**
   * What is aboard follows her hull: sunk since it went aboard, it lies in that hull's hold (Sea's sunk record);
   * that record gone (she is afloat again), it is aboard again.
   */
  function settle(): void {
    const a = s.chain.aboard;
    if (a.sunk !== null) {
      if (s.sea.sunk.some((h) => h.id === a.sunk)) return;
      Object.assign(a, { sunk: null, since: s.sea.nextSunk });
    }
    if (a.oil + a.blocks === 0) {
      if (a.since !== 0 || a.craft !== 'first') Object.assign(a, newAboard());
      return;
    }
    const h = s.sea.sunk.find((x) => x.id >= a.since && (a.craft === 'first' ? x.kind === 'first' && x.ship === null : x.ship?.id === a.craft));
    if (!h) return;
    a.sunk = h.id;
    for (const what of CARRIED) if (a[what] > 0) h.hold[what] = (h.hold[what] ?? 0) + a[what];
  }
  /** How many of `what` one boatload onto `craft` would take now, or why none. */
  function loadable(what: Carried, craft: 'first' | number): { n: number } | { why: LoadWhy } {
    if (!(what in CARGO)) return { why: 'cargo' };
    settle();
    const a = s.chain.aboard;
    // (Neighbours 02b) One load at a time in her hold: a load for a town aboard, nothing for the lighthouses.
    if (neighboursBag(s).hold !== null) return { why: 'hold' };
    if (a.sunk !== null) return { why: 'sunk' };
    if (a.oil + a.blocks > 0 && a.craft !== craft) return { why: 'carrying' };
    const kind = kindOf(craft);
    if (!kind) return { why: 'craft' };
    if (CARGO[what].trip[kind] - a[what] <= 0) return { why: 'full' };
    const owedAll = ctx.lighthouseList().reduce((n, l) => n + (chain.owedAt(l.id)[what] ?? 0), 0);
    if (owedAll - a[what] <= 0) return { why: 'owed' };
    const have = what === 'oil' ? Math.floor(s.gold / CARGO.oil.gold) : Math.max(0, Math.floor(ctx.blocksLeft()));
    if (have <= 0) return { why: what === 'oil' ? 'gold' : 'blocks' };
    return { n: Math.min(CARGO[what].trip[kind] - a[what], owedAll - a[what], have) };
  }
  const stateOf = (id: string): 'lit' | 'contested' | 'dead' => (ctx.lighthouseLit(id) ? 'lit' : s.chain.begun.includes(id) ? 'contested' : 'dead');
  return {
    setLighthouses(list) {
      ctx.setLighthouseList(list);
    },
    lighthouses() {
      return ctx.lighthouseList().map((l) => ({ ...l, off: { ...l.off }, state: stateOf(l.id), gold: ctx.lighthouseGold(l.id) ?? 0 }));
    },
    farLighthouse() {
      const all = ctx.lighthouseList();
      const ten = all.filter((l) => l.n !== GREAT.n);
      const lit = ten.filter((l) => ctx.lighthouseLit(l.id));
      const next = ctx.lighthouseNext();
      if (lit.length < CHAIN.farAfter || !next || next.n === GREAT.n) return null;
      const fire = s.fire.x !== null && s.fire.z !== null ? [{ x: s.fire.x, z: s.fire.z }] : [];
      const from = [...fire, ...lit];
      const far = ten.find((l) => l.n > next.n && !ctx.lighthouseLit(l.id) && from.some((p) => Math.hypot(p.x - l.x, p.z - l.z) <= CHAIN.far));
      return far ? { id: far.id, x: far.x, z: far.z } : null;
    },
    lighthousePrice(id) {
      const gold = ctx.lighthouseGold(id);
      return gold === null ? null : { gold };
    },
    owed(id) {
      return ctx.lighthouseList().some((l) => l.id === id) ? chain.owedAt(id) : null;
    },
    load(what, craft = 'first') {
      const l = loadable(what, craft);
      if ('why' in l) return 0;
      const a = s.chain.aboard;
      const n = l.n;
      if (what === 'oil') s.gold -= n * CARGO.oil.gold;
      else s.lost.blocks += n; // gone out of her blocks, aboard
      if (a.oil + a.blocks === 0) Object.assign(a, { craft, since: s.sea.nextSunk, sunk: null });
      a[what] += n;
      ctx.emit('changed', null);
      return n;
    },
    loadWhy(what, craft = 'first') {
      const l = loadable(what, craft);
      return 'why' in l ? l.why : null;
    },
    aboard() {
      settle();
      const a = s.chain.aboard;
      return a.sunk !== null ? { oil: 0, blocks: 0, craft: a.craft } : { oil: a.oil, blocks: a.blocks, craft: a.craft };
    },
    carryUp(id) {
      settle();
      const out: Record<Carried, number> = { oil: 0, blocks: 0 };
      const l = ctx.lighthouseList().find((p) => p.id === id);
      const a = s.chain.aboard;
      if (!l || a.sunk !== null || ctx.lighthouseLit(id)) return out;
      const c = claims(ctx).get(l.n);
      if (c?.ready && !c.ready()) return out;
      const owed = chain.owedAt(id);
      for (const what of CARRIED) {
        const n = Math.min(a[what], owed[what] ?? 0);
        if (n <= 0) continue;
        a[what] -= n;
        const g = (s.chain.given[id] ??= {});
        g[what] = (g[what] ?? 0) + n;
        out[what] = n;
      }
      if (out.oil + out.blocks === 0) return out;
      chain.begin(id);
      for (const what of CARRIED) if (out[what] > 0) ctx.emit('carried', { id, what, n: out[what], given: chain.givenAt(id, what), of: chain.wants(id, what) });
      ctx.emit('changed', null);
      return out;
    },
    relightBlock(id) {
      return ctx.relightBlock(id);
    },
  };
}
