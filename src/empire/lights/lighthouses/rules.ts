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
// The price (Slice 01: the plain one). A lighthouse's own folder claims its number (`ctx.claimLighthouse`,
// claim.ts): its gold, its guard (`ready`) and its gift. A number nobody claims is plain (CHAIN's gold,
// CHAIN.plainGift blocks). E at it with the gold lights it: Sea's relight asks `relightBlock` first, takes the gold
// whole and calls `lighthouseRelit` after: the gift comes home there, once. Nothing is carried out to one (the
// casks, the blocks and the boatloads are gone; an old save's half-carried price is simply unlit).

import { key } from '@/core/grid';
import { greatLighthouseReach } from '../../light';
import type { Empire, LighthousePlace, NationId, RelightBlock } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { LIT_WATER } from '../sea/tuning';
import type { LighthouseClaim, LighthouseHandle } from './claim';
import { CHAIN, GREAT } from './tuning';
import { wonderGold, wonderReach } from './wonders';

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
  /** The next to chase: the lowest of 1 to 10 not lit; with all of them lit the Great one; with that lit, none. (Slice 01c: a wonder's light is never chased.) */
  function lighthouseNext(): LighthousePlace | null {
    const all = lighthouseList().filter((l) => l.kind !== 'wonder');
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
    if (c && typeof c.gold === 'number') return Math.max(0, c.gold);
    // (Slice 01c) A wonder's light: dearer the farther out on the chart.
    if (l.kind === 'wonder') return wonderGold(l, s.fire.x !== null && s.fire.z !== null ? { x: s.fire.x, z: s.fire.z } : (lighthouseList()[0] ?? l));
    if (l.n === GREAT.n) return CHAIN.great;
    if (l.n === 6) return CHAIN.six;
    return CHAIN.gold[Math.min(CHAIN.gold.length, Math.max(1, l.n)) - 1]!;
  }
  /** Why one cannot be bought whatever the gold: a fort (beat its nation), or the Great one before every other is lit. */
  function lighthouseRefuses(id: string): 'fort' | 'great' | null {
    const l = placeOf(id);
    if (!l) return null;
    if (l.kind === 'fort') return 'fort';
    // (World 04) The Great one lights last of all: after every other light of the chain, the wonders' too.
    if (l.n === GREAT.n && lighthouseList().some((o) => o.n !== GREAT.n && !lighthouseLit(o.id))) return 'great';
    return null;
  }
  /** A lit lighthouse's great light and lit water: the Great one's clear the whole map. */
  function lighthouseReach(id: string): { light: number; water: number } | null {
    if (placeOf(id)?.n === GREAT.n || id === GREAT.id) return { light: greatLighthouseReach(CHAIN.map), water: Math.ceil(Math.hypot(CHAIN.map, CHAIN.map)) };
    const ground = claimOf(id)?.ground;
    if (typeof ground === 'number' && ground > 0) return { light: ground, water: LIT_WATER };
    // (Slice 01c) A wonder's light clears the whole wonder, land and water.
    const wonder = placeOf(id)?.kind === 'wonder' ? wonderReach(id) : null;
    return wonder ? { light: wonder, water: wonder } : null;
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
      begin() {
        const id = idOf();
        if (id !== null) begin(id);
      },
    };
  }
  Object.assign(ctx, { lighthouseList, setLighthouseList, lighthouseLit, lighthouseNext, lighthouseGold, lighthouseRefuses, lighthouseReach, claimLighthouse, relightBlock, lighthouseRelit });

}

export function lighthousesApi(ctx: Ctx): Partial<Empire> {
  const s = ctx.s;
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
      const ten = all.filter((l) => l.n !== GREAT.n && l.kind !== 'wonder');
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
    relightBlock(id) {
      return ctx.relightBlock(id);
    },
  };
}
