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

import { greatLighthouseReach } from '../../light';
import type { Empire, LighthousePlace, NationId } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { CHAIN, GREAT } from './tuning';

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
  /** What relighting one costs (0 for a fort, won by beating them); null if it is none of the chain. */
  function lighthouseGold(id: string): number | null {
    const l = placeOf(id);
    if (!l) return null;
    if (l.n === GREAT.n) return CHAIN.great;
    if (l.kind === 'fort') return 0;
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
    return placeOf(id)?.n === GREAT.n || id === GREAT.id ? { light: greatLighthouseReach(CHAIN.map), water: Math.ceil(Math.hypot(CHAIN.map, CHAIN.map)) } : null;
  }
  Object.assign(ctx, { lighthouseList, setLighthouseList, lighthouseLit, lighthouseNext, lighthouseGold, lighthouseRefuses, lighthouseReach });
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
  };
}
