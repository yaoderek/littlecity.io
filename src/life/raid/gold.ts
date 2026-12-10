// A raid for real gold (Little Empire, design 6.6; docs/empire/CONTRACTS.md 3.4). Free build's raids
// never have one of these: `raid.gold` is null there and nothing in raid.ts changes.
//
//   the loot     each looter's trip fills a sack: from the nearest purse worth it (he goes to
//                where it lies and grabs it), else from the treasury (he kicks in the town hall's door,
//                or the biggest house's). `raid.take()` says how much is in it.
//   the sacks    a sack is a thing in the world. Carried, it glints. Dropped where its raider is beaten,
//                thrown, struck or blown up: it lies there for the player to tap (`recovered`). Piled at
//                the landing; aboard at the recall horn; `lost` when the ship gets away with it. If the
//                ship is sunk, its sacks float and wash ashore. Sacks left on the shore lie there.
//   the hull     the longship takes `terms.hull` hits to sink: a cannon ball or lightning is one, a bomb
//                two, the nuke sinks it. Its three drawn stages are spread over the hits (it burns, but
//                only the last hit sends it down).
//   the end      ended('sunk') if it went down; 'looted' if it got away with coins; else 'repelled'
//                (the town cheers on the shore). Cut short (the page goes, the town changes): 'cut'.
//
// The sacks outlive the raid; they live in `sacksOf(stage)`.
//
// (The Lights, Stage 1 join: the first Empire build that made these is retired and nothing makes one
// now; kept, with the empire it asks reduced to `RaidEmpire` below, for the raids of a later stage.)

import { CELL_H, key, keyX, keyZ, type CellKey, keyY, SIZE_X, SIZE_Z } from '@/core/grid';
import type { LifeStage } from '../api';
import type { Person } from '../people/crowd';
import type { Board, PlanStep } from '../town/board';
import { raidsOf } from './raids';
import type { Raid, Raider } from './raid';

/** A sack of gold lying in the world (not in anybody's hands). */
export interface Sack {
  id: number;
  coins: number;
  x: number;
  y: number;
  z: number;
  /** Lying on land, or floating (it drifts in and washes ashore). */
  afloat: boolean;
  /** Seconds since it was dropped (it tumbles down first). */
  age: number;
  /** Where it was let go, for its fall. */
  fromY: number;
}

export interface Sacks {
  list: Sack[];
  next: number;
  /** A raid's outcome, for the shore's cheer: where, and how it went. */
  ended: { how: 'repelled' | 'looted' | 'sunk' | 'cut'; x: number; z: number; at: number }[];
}

const sacksBy = new WeakMap<LifeStage, Sacks>();
/** The sacks lying in a town (made the first time). */
export function sacksOf(stage: LifeStage): Sacks {
  let s = sacksBy.get(stage);
  if (!s) sacksBy.set(stage, (s = { list: [], next: 1, ended: [] }));
  return s;
}

/** What a raid for gold is told when it is sighted. */
export interface RaidTerms {
  /** Hits the longship takes before it sinks (design 6.6). */
  hull: number;
  /** Seconds of warning between the horn and the landing. */
  warning: number;
  /** The most this raid may take from the treasury in all. */
  limit: number;
}

/** The empire as a raid for gold asks it. */
export interface RaidEmpire {
  purses(): readonly { key: string; at: CellKey; amount: number }[];
  readonly raid: {
    /** A looter fills a sack at a purse (by key) or from the treasury (null). Returns the coins in the sack. */
    take(purse: string | null): number;
    /** The ship got away with these sacks. */
    lost(coins: number): void;
    /** It is over. */
    ended(how: 'repelled' | 'looted' | 'sunk' | 'cut'): void;
  };
}

/** A purse is worth a looter's trip from this many coins. */
const SACK_PURSE_MIN = 20;

export class RaidGold {
  hits = 0;
  /** Coins in each raider's hands. */
  readonly carried = new Map<Raider, number>();
  /** Where each raider carrying gold was last seen (for a drop). */
  private seen = new Map<Raider, { x: number; y: number; z: number }>();
  /** The sacks in each landing's pile, by their coins. */
  readonly piles: number[][] = [];
  /** Coins aboard. */
  aboard = 0;
  finished = false;

  constructor(readonly empire: RaidEmpire, readonly terms: RaidTerms, private stage: LifeStage, private raid: Raid) {
    for (let i = 0; i < raid.site.landings.length; i++) this.piles.push([]);
  }

  /** The longship's drawn stage for a number of hits: 0 sound, 1 scorched, 2 burning, 3 broken (sinks). */
  stageFor(hits: number): 0 | 1 | 2 | 3 {
    const h = Math.max(1, this.terms.hull);
    if (hits >= h) return 3;
    if (hits >= (2 * h) / 3) return 2;
    if (hits >= h / 3) return 1;
    return 0;
  }

  /**
   * A looter's trip in Empire: the steps to fill a sack, or null (nothing left to take: the treasury is
   * as empty as the raid's limit allows, and no purse has coins).
   */
  trip(r: Raider, p: Person, board: Board, toPile: (load: 'gold') => PlanStep): PlanStep[] | null {
    const e = this.empire;
    const nav = board.nav;
    if (!nav) return null;
    // The nearest purse with coins in it, that he can walk to.
    let best: { key: string; at: CellKey; d: number } | null = null;
    for (const q of e.purses()) {
      // A looter goes only for a purse worth the trip (raid.take gives 0 for less).
      if (q.amount < SACK_PURSE_MIN) continue;
      const cell = walkableNear(board, q.at);
      if (cell === null) continue;
      const d = board.dist(cell, p.cell);
      if (!best || d < best.d) best = { key: q.key, at: cell, d };
    }
    if (best) {
      const purse = best.key;
      const grab = board.stepAt(best.at, { pose: 'tend', linger: 0.9, brisk: true, tag: 'raid:purse', done: (q) => {
        const n = e.raid.take(purse);
        if (n > 0) {
          this.carried.set(r, (this.carried.get(r) ?? 0) + n);
          q.load = 'gold';
        }
      } });
      return [grab, toPile('gold')];
    }
    // The treasury: the town hall, else the biggest house.
    const shape = board.shape;
    if (!shape) return null;
    let hall: number | null = null, size = 0;
    for (const [sid, role] of shape.roles) if (role.role === 'town-hall') hall = sid;
    if (hall === null) {
      for (const s of shape.structures.values()) if (s.kind === 'house' && s.cells.length > size) {
        size = s.cells.length;
        hall = s.id;
      }
    }
    if (hall === null) return null;
    const door = (nav.doorsOf.get(hall) ?? []).map((i) => nav.doors[i]!).find((d) => d.node >= 0 && !d.hatch);
    if (!door) return null;
    const cell = nav.nodes[door.node]!.cell;
    const kick = board.stepAt(cell, { pose: 'kick', linger: 0.7, brisk: true, tag: 'raid:kick' });
    const inside = board.stepIn(hall, { cell, pose: 'stand', linger: 2.2, tag: 'raid:treasury', done: (q) => {
      const n = e.raid.take(null);
      if (n > 0) {
        this.carried.set(r, (this.carried.get(r) ?? 0) + n);
        q.load = 'gold';
      }
    } });
    return inside ? [kick, inside, toPile('gold')] : null;
  }

  /** A sack laid on the landing's pile (or, the pile full, kept to go aboard with him). */
  piled(r: Raider, landing: number, put: boolean): void {
    const n = this.carried.get(r) ?? 0;
    if (n <= 0) return;
    if (put) {
      this.piles[landing]?.push(n);
      this.carried.delete(r);
    }
  }

  /** He went aboard with whatever he had in his hands, and a sack off the pile if he took one. */
  boarded(r: Raider, landing: number, fromPile: boolean): void {
    this.aboard += this.carried.get(r) ?? 0;
    this.carried.delete(r);
    this.seen.delete(r);
    if (fromPile) this.aboard += this.piles[landing]?.pop() ?? 0;
  }

  /** Repelled ashore: what they hold, and the piles, are left where they are (for the player to pick up). */
  dropAll(board: Board | null): void {
    for (const [r] of this.carried) this.drop(r);
    this.raid.site.landings.forEach((l, i) => {
      const pile = this.piles[i] ?? [];
      pile.forEach((n, k) => this.lay(n, l.x - l.ox * 0.2 + (k % 3 - 1) * 0.3, l.y, l.z - l.oz * 0.2 + (Math.floor(k / 3) - 0.5) * 0.3, false, l.y + 0.3));
      pile.length = 0;
    });
    void board;
  }

  /** Every frame: a raider whose sack has left his hands (beaten, thrown, struck, blown up) has dropped it. */
  watch(): void {
    for (const [r, n] of this.carried) {
      const p = r.person;
      if (p && p.mode !== 'gone') this.seen.set(r, { x: p.x, y: p.y, z: p.z });
      if (n > 0 && (!p || p.mode === 'gone' || p.load !== 'gold')) this.drop(r);
    }
  }

  private drop(r: Raider): void {
    const n = this.carried.get(r) ?? 0;
    this.carried.delete(r);
    const at = this.seen.get(r) ?? (r.person ? { x: r.person.x, y: r.person.y, z: r.person.z } : null);
    this.seen.delete(r);
    if (n <= 0 || !at) return;
    const shape = raidsOf(this.stage).shape;
    const col = shape ? shape.terrain.height[Math.max(0, Math.min(SIZE_X - 1, Math.floor(at.x))) + Math.max(0, Math.min(SIZE_Z - 1, Math.floor(at.z))) * SIZE_X] ?? 0 : 1;
    this.lay(n, at.x, Math.max(col * CELL_H, Math.min(at.y, 30)), at.z, col === 0, at.y + 0.5);
  }

  private lay(coins: number, x: number, y: number, z: number, afloat: boolean, fromY: number): void {
    const s = sacksOf(this.stage);
    s.list.push({ id: s.next++, coins, x, y, z, afloat, age: 0, fromY });
  }

  /** The raid is over. */
  finish(how: 'auto' | 'cut', board: Board | null): void {
    if (this.finished) return;
    this.finished = true;
    const raid = this.raid;
    const e = this.empire;
    const l = raid.site.landings[0]!;
    const sunk = raid.ship ? raid.shipState === 'sunk' : raid.boatState.every((b) => b === 'sunk');
    // Anything still in hands or on the piles stays in the town.
    this.dropAll(board);
    let outcome: 'repelled' | 'looted' | 'sunk' | 'cut';
    if (how === 'cut') {
      outcome = 'cut';
      // Cut short: the empire gives back every coin not yet lost or recovered; the sacks are gone with it.
      sacksOf(this.stage).list.length = 0;
    } else if (sunk) {
      outcome = 'sunk';
      // Its sacks float up where it went down, to wash ashore.
      const v = raid.lead;
      let k = 0;
      for (let left = this.aboard; left > 0; k++) {
        const n = Math.min(left, 60);
        left -= n;
        this.lay(n, v.x + (k % 3 - 1) * 0.5, 0.4, v.z + (Math.floor(k / 3) - 0.5) * 0.5, true, 0.6);
      }
      this.aboard = 0;
    } else if (this.aboard > 0) {
      outcome = 'looted';
      e.raid.lost(this.aboard);
      this.aboard = 0;
    } else outcome = 'repelled';
    e.raid.ended(outcome);
    sacksOf(this.stage).ended.push({ how: outcome, x: l.x, z: l.z, at: 0 });
  }
}

/** A walkable cell at or beside a purse's cell (a stall's purse is on the ground in front of it). */
function walkableNear(board: Board, at: CellKey): CellKey | null {
  const nav = board.nav!;
  if (nav.nodeAt.has(at)) return at;
  const x = keyX(at), z = keyZ(at), y = keyY(at);
  for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
    const c = key(x + dx, y, z + dz);
    if (x + dx >= 0 && z + dz >= 0 && x + dx < SIZE_X && z + dz < SIZE_Z && nav.nodeAt.has(c)) return c;
  }
  return null;
}

/**
 * A cannon ball reaches (x, z) (the pieces owner's cannon calls this): if a raid's longship (or a boat)
 * lies there, it takes one hit. True when something was hit.
 */
export function hitLongship(stage: LifeStage, x: number, z: number): boolean {
  for (const raid of raidsOf(stage).list) if (raid.cannonHit(x, z)) return true;
  return false;
}
