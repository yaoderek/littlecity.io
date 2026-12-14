// The visits as the town draws them (Home 08): which visitor is drawn at which place now, so a visitor at a
// place a quiet moment holds sits in with it (moments.system.ts `join`). The rules' deck (which visitor
// comes, one at a time, in the order called) is src/empire/lights/home/visits.ts. Owner: Home.
//
// A visit's drawing calls `visitorsOf(stage).come(name, place)` when it arrives somewhere and `go(name)` when it
// leaves. Nothing here is saved.

import { defineSystem, type LifeStage } from '@/life/api';
import { momentsOf } from '../moments/moments.system';

export class VisitorsDrawn {
  private at = new Map<string, string>();
  constructor(private stage: LifeStage) {}

  /** `name` is drawn at `place`: the moment there now it has joined, or null. */
  come(name: string, place: string): string | null {
    this.go(name);
    this.at.set(name, place);
    return momentsOf(this.stage).join(place, name);
  }

  /** `name` has left wherever it was. */
  go(name: string): void {
    const place = this.at.get(name);
    if (place === undefined) return;
    this.at.delete(name);
    momentsOf(this.stage).leave(place, name);
  }

  /** Where `name` is drawn now, or null. */
  where(name: string): string | null {
    return this.at.get(name) ?? null;
  }
}

const drawn = new WeakMap<LifeStage, VisitorsDrawn>();

/** The stage's visitors drawn (made on first ask). */
export function visitorsOf(stage: LifeStage): VisitorsDrawn {
  let d = drawn.get(stage);
  if (!d) drawn.set(stage, (d = new VisitorsDrawn(stage)));
  return d;
}

export default defineSystem<{ stage: LifeStage }>({
  id: 'lights.visits',
  order: 38,
  create: (ctx) => {
    visitorsOf(ctx.stage);
    return { stage: ctx.stage };
  },
  update() {},
  dispose(st) {
    drawn.delete(st.stage);
  },
});
