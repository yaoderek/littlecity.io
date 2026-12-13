// Lend a hand (Home 02): the work a tap may start now, who goes, and what it pays. Owner: Home.
//
// A hand is a spar on the beach in the first night, a ripe crop, or a tree in the light. `lend` sends the
// nearest free person by the walk and holds them for that hand; `lent` pays once, when the work is done.
// Free people: those living in a home who are not its workers nor a taught trade's, and, until two are awake
// in homes, the castaways by the fire. Who is held lives only in the session (a reload sends nobody).

import { type CellKey, key, keyX, keyZ } from '@/core/grid';
import type { Hand, Lend } from '../../lights-api';
import type { Ctx } from '../shared/context';
import { besideCell, gridSteps, layOutSpars, nearestFree, nodeNear, walkOut } from './hands';
import { HANDS, TOWN_DAY } from './tuning';

/** Where free people are: a home's door (or the fire), how many, and the home. */
interface Origin {
  cell: CellKey;
  node: number | null;
  free: number;
  home: CellKey | null;
}

/** What Home's rules lend needs from them. */
export interface LendRules {
  goldKnown(): boolean;
  /** People in each lived-in home, by home id (the reached homes, filled in order: Home 03b). */
  filled(): Map<number, number>;
  /** What a spar fed now pays. */
  sparPays(): { gold: number; blocks: number };
  /** Feed spar `i` to the fire (null: it is gone, or it is not the night). */
  feedSparAt(i: number): unknown;
  /** Spars already fed this session, by index. */
  sparTaken: Set<number>;
  ripePays(key: string): number;
  /** The orchard's load eaten: the town knows the orchard. */
  ate(kind: string): void;
}

export interface Lending {
  hands(): Hand[];
  lend(key: string): Lend | null;
  lent(key: string): { gold: number; blocks: number } | null;
  unlend(key: string): void;
  sparsAt(): { key: string; at: CellKey }[];
}

export function lendingOf(ctx: Ctx, r: LendRules): Lending {
  const s = ctx.s;
  /** Hands lent and not yet done: the hand's key, and the cell of the place its person came from. */
  const holds = new Map<string, CellKey>();
  let spots: CellKey[] = [];
  let spotsFor: { nav: unknown; x: number | null; z: number | null } | null = null;
  let placesFor: unknown = null;
  let places = new Map<string, number[]>();

  /** The wreck's spars, laid within HANDS.sparReach steps of the fire once a walking graph and a fire are known. */
  function sparSpots(): CellKey[] {
    const nav = ctx.walks.nav;
    if (!nav || s.fire.x === null || s.fire.z === null) return spots;
    if (spotsFor && spotsFor.nav === nav && spotsFor.x === s.fire.x && spotsFor.z === s.fire.z) return spots;
    const moved = spotsFor !== null && (spotsFor.x !== s.fire.x || spotsFor.z !== s.fire.z);
    spotsFor = { nav, x: s.fire.x, z: s.fire.z };
    const fire = nodeNear(nav, s.fire.x, s.fire.z);
    if (fire === null) return spots;
    const fresh = layOutSpars(nav, fire, s.seed, HANDS.spars, { reach: HANDS.sparReach, min: HANDS.sparMin, apart: HANDS.sparApart });
    // A spar stays where it lay while the ground under it still stands; one whose ground went takes a fresh place.
    if (moved || spots.length === 0) spots = fresh;
    else {
      const near = walkOut(nav, [fire], HANDS.sparReach);
      spots = spots.map((c) => {
        const at = nav.nodeAt.get(c);
        return at !== undefined && near.has(at) ? c : -1;
      });
      for (let i = 0; i < spots.length; i++) if (spots[i] === -1) spots[i] = fresh.find((c) => !spots.includes(c)) ?? -1;
      spots = spots.filter((c) => c !== -1);
    }
    return spots;
  }
  function sparsAt(): { key: string; at: CellKey }[] {
    if (s.night.first === 'done') return [];
    const out: { key: string; at: CellKey }[] = [];
    sparSpots().forEach((at, i) => {
      if (!r.sparTaken.has(i) && out.length < s.night.spars) out.push({ key: `spar:${i}`, at });
    });
    return out;
  }

  /** Where the free people are now (holds taken off). */
  function origins(): Origin[] {
    const nav = ctx.walks.nav;
    const by = new Map<CellKey, Origin>();
    const add = (cell: CellKey, node: number | null, home: CellKey | null, n: number) => {
      const o = by.get(cell);
      if (o) o.free += n;
      else by.set(cell, { cell, node, free: n, home });
    };
    const busy = new Map<CellKey, number>();
    for (const p of ctx.list) if (p.worker !== null && p.worker !== undefined && p.kind !== 'fisher' && p.kind !== 'route') busy.set(p.worker, (busy.get(p.worker) ?? 0) + 1);
    for (const t of Object.values(s.taught)) if (t) busy.set(t.home, (busy.get(t.home) ?? 0) + 1);
    const filled = r.filled();
    for (const h of ctx.homeList) {
      const k = filled.get(h.id) ?? 0;
      const taken = Math.min(k, busy.get(h.door) ?? 0);
      busy.set(h.door, (busy.get(h.door) ?? 0) - taken);
      if (k - taken <= 0) continue;
      // The door's node (a home whose door the walks did not reach: the node nearest its door).
      const node = nav ? (ctx.walks.door.get(h.id) ?? nodeNear(nav, keyX(h.door), keyZ(h.door))) : null;
      add(node !== null && nav ? nav.nodes[node]!.cell : h.door, node, h.door, k - taken);
    }
    const castaways = Math.max(0, HANDS.castaways - ctx.awake());
    if (castaways > 0 && s.fire.x !== null && s.fire.z !== null) {
      const node = nav ? nodeNear(nav, s.fire.x, s.fire.z) : null;
      add(node !== null && nav ? nav.nodes[node]!.cell : key(s.fire.x, 0, s.fire.z), node, null, castaways);
    }
    for (const from of holds.values()) {
      const o = by.get(from);
      if (o) o.free--;
    }
    return [...by.values()].filter((o) => o.free > 0);
  }

  /** The nodes a person stands on to work a hand. */
  function workNodes(h: Hand): number[] {
    const nav = ctx.walks.nav;
    if (!nav) return [];
    if (h.kind === 'ripe') {
      if (placesFor !== ctx.walks) {
        placesFor = ctx.walks;
        places = new Map();
        for (const [node, fs] of ctx.walks.at) for (const f of fs) places.set(f.key, [...(places.get(f.key) ?? []), node]);
      }
      const at = places.get(h.key.slice(5));
      if (at && at.length > 0) return at;
    }
    return besideCell(nav, h.at);
  }

  /** Every hand there is, lent or not, offered or not. */
  function all(): Hand[] {
    const out: Hand[] = [];
    if (s.night.first === 'night' && s.night.spars > 0) for (const sp of sparsAt()) out.push({ key: sp.key, kind: 'spar', at: sp.at, pays: r.sparPays() });
    for (const k of s.ripe) {
      const p = ctx.byKey.get(k);
      if (p) out.push({ key: `ripe:${k}`, kind: 'ripe', at: p.at, pays: { gold: r.ripePays(k), blocks: 0 } });
    }
    const stumps = new Set(s.stumps.map((t) => t.at));
    for (const c of ctx.trees) if (!stumps.has(c)) out.push({ key: `fell:${c}`, kind: 'fell', at: c, pays: { gold: 0, blocks: HANDS.fellBlocks } });
    return out;
  }

  function hands(): Hand[] {
    const from = origins();
    if (from.length === 0) return [];
    const nav = ctx.walks.nav;
    const near = nav ? walkOut(nav, from.map((o) => o.node).filter((n): n is number => n !== null), HANDS.reach) : null;
    return all().filter((h) => {
      if (holds.has(h.key)) return false;
      if (!nav || !near) return from.some((o) => gridSteps(o.cell, h.at) <= HANDS.reach);
      return workNodes(h).some((n) => near.has(n));
    });
  }

  function lend(k: string): Lend | null {
    const h = hands().find((x) => x.key === k);
    if (!h) return null;
    const from = origins();
    const nav = ctx.walks.nav;
    let o: Origin | undefined;
    let walk: CellKey[];
    if (nav) {
      const byNode = new Map<number, Origin>();
      for (const x of from) if (x.node !== null) byNode.set(x.node, x);
      const got = nearestFree(nav, workNodes(h), (n) => byNode.has(n), HANDS.reach);
      if (!got) return null;
      o = byNode.get(got.node)!;
      walk = got.walk;
    } else {
      o = from.filter((x) => gridSteps(x.cell, h.at) <= HANDS.reach).sort((a, b) => gridSteps(a.cell, h.at) - gridSteps(b.cell, h.at))[0];
      if (!o) return null;
      walk = [o.cell, h.at];
    }
    holds.set(k, o.cell);
    return { key: k, from: o.cell, home: o.home, walk, steps: walk.length - 1 };
  }

  function lent(k: string): { gold: number; blocks: number } | null {
    const from = holds.get(k);
    if (from === undefined) return null;
    holds.delete(k);
    const [kind, rest] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
    if (kind === 'spar') {
      const i = Number(rest);
      if (!sparsAt().some((sp) => sp.key === k)) return null;
      const pays = r.sparPays();
      return r.feedSparAt(i) === null ? null : pays;
    }
    if (kind === 'ripe') {
      const p = ctx.byKey.get(rest);
      if (!p || !s.ripe.includes(rest)) return null;
      const g = ctx.gather(rest, 'tap');
      if (!g) return null;
      ctx.carried(g.id, g.stops.length - 1);
      r.ate(p.kind);
      return { gold: r.goldKnown() ? g.gold : 0, blocks: 0 };
    }
    if (kind === 'fell') {
      const c = Number(rest);
      if (s.stumps.some((t) => t.at === c) || !ctx.trees.includes(c)) return null;
      // A sapling where the tree stood: a tree again after HANDS.saplingDays town days.
      s.stumps.push({ at: c, back: s.played + HANDS.saplingDays * TOWN_DAY });
      ctx.addBlocks(HANDS.fellBlocks, c, 'felling');
      // The one who felled it learns (the home nearest where they set out from), not the home nearest the tree.
      ctx.learn('woodcutter', from);
      ctx.emit('changed', null);
      return { gold: 0, blocks: HANDS.fellBlocks };
    }
    return null;
  }

  function unlend(k: string): void {
    holds.delete(k);
  }

  return { hands, lend, lent, unlend, sparsAt };
}

