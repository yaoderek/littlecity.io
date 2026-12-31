// The rules' ships told to the base game's shipyard (./hooks.ts), and what it hands back. Owner: Ships. Pure of
// the stage: the empire's `ships()`, `yards()` and its `launched` event in, the yard's orders out.
//
//   building   a ship of the rules' on a yard's slip: the yard's order (her drawing, scale, look, progress)
//   launched   the rules' `launched`: the yard is told to launch her (`launch`) until its people have the wedges
//              out (`sliding`); she is then the yard's until she comes to rest afloat (`afloat`), handed over
//              with her drawing to the fleet (./fleet.system.ts)
//
// A ship the yard never launches (its yard gone before the event was seen) is simply idle: the fleet draws her
// lying at the quay.

import type { CellKey } from '@/core/grid';
import { hash } from '@/core/rand';
import type { Empire, Ship, ShipKind, Yard } from '@/empire/lights-api';
import { drawingOf, SKIFF_SCALE } from '@/empire/voyage/sailing';
import type { Afloat, YardHooks, YardOrder } from './hooks';

/** The part of the rules the ships read. */
export type ShipsEmpire = Pick<Empire, 'ships' | 'yards' | 'on'>;

/** A ship's drawing and its scale live in the rules (src/empire/voyage/sailing.ts, beside `HULL`), given on from here. */
export { drawingOf, SKIFF_SCALE };

/** Her paint (a seed for the drawing's look), from her id: the same every time she is drawn. */
export function lookOf(ship: number): number {
  return Math.abs(hash(ship, 'lights-ship')) % 1000;
}

export class Director {
  /** Read once a frame (`refresh`): the rules' ships and yards. */
  ships: readonly Ship[] = [];
  /** Her shipyards, (Sea 43) an older town's boathouses after them: each has a slip, a hull on it and a launch. */
  yards: readonly Yard[] = [];
  /** Launched by the rules and not yet down the ways, by yard key. */
  readonly pending = new Map<string, { ship: number; kind: ShipKind }>();
  /** Down the ways and not yet at rest (the yard draws them). */
  readonly sliding = new Set<number>();
  /** Come to rest afloat, handed over and not yet taken by the fleet. */
  readonly afloat = new Map<number, Afloat>();
  readonly hooks: YardHooks;
  private off: () => void;

  constructor(private empire: ShipsEmpire) {
    this.off = empire.on('launched', (p) => {
      this.refresh();
      if (this.yards.some((y) => y.key === p.yard)) this.pending.set(p.yard, { ship: p.ship, kind: p.kind });
      else if (this.docks.has(p.yard)) this.sliding.add(p.ship);
    });
    this.hooks = {
      order: (anchor) => this.order(anchor),
      sliding: (anchor, ship) => {
        for (const [k, v] of this.pending) if (v.ship === ship) this.pending.delete(k);
        void anchor;
        this.sliding.add(ship);
      },
      afloat: (a) => {
        this.sliding.delete(a.ship);
        this.afloat.set(a.ship, a);
        return true;
      },
    };
    this.refresh();
  }

  /** (Home 46) The dry docks drawn now, by the rules' yard key: each floats its own ship out (../home/great/great.show.ts). */
  readonly docks = new Set<string>();

  /** (Home 18) The ship whose frames stand in the great dry dock now, not on the slip (../home/great/great.show.ts). */
  inDock: number | null = null;

  /** Once a frame. A launch whose yard has gone is dropped (she lies at the quay). */
  refresh(): void {
    this.ships = this.empire.ships();
    this.yards = this.empire.yards();
    for (const k of [...this.pending.keys()]) if (!this.yards.some((y) => y.key === k)) this.pending.delete(k);
  }

  /** The yard whose dock's smallest cell is `anchor`. */
  yardAt(anchor: CellKey): Yard | null {
    return this.yards.find((y) => y.at === anchor) ?? null;
  }

  order(anchor: CellKey): YardOrder | null {
    const y = this.yardAt(anchor);
    if (!y) return null;
    const p = this.pending.get(y.key);
    if (p) return { ship: p.ship, ...drawingOf(p.kind), look: lookOf(p.ship), progress: 1, launch: true };
    const on = this.ships.find((s) => s.yard === y.key && s.state === 'building' && s.id !== this.inDock);
    if (!on) return null;
    return { ship: on.id, ...drawingOf(on.kind), look: lookOf(on.id), progress: on.progress, launch: false };
  }

  /** Is this ship the yard's to draw now (on the slip, waiting to slide, or sliding)? */
  onSlip(ship: number): boolean {
    if (this.sliding.has(ship)) return true;
    for (const p of this.pending.values()) if (p.ship === ship) return true;
    return this.ships.some((s) => s.id === ship && s.state === 'building');
  }

  /** The fleet takes a ship handed over afloat (once). */
  take(ship: number): Afloat | null {
    const a = this.afloat.get(ship) ?? null;
    this.afloat.delete(ship);
    return a;
  }

  dispose(): void {
    this.off();
  }
}
