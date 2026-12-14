// The deck of quiet moments (Home 08), as the town keeps it: at most one moment at a place at a time, and a
// visitor at the same place joins it. Owner: Home.
//
// A moment's drawing (`moments/<name>/<name>.show.ts`) asks `momentsOf(stage).claim(name, place)` before it
// begins (false: another moment has the place; it waits for the next evening) and `release(name)` when its
// last person has gone; a visitor's drawing asks `join(place, who)` to sit in with whatever is on there. Nobody
// lists the moments: each claims for itself. Nothing here is saved.

import { defineSystem, type LifeStage } from '@/life/api';

export class MomentDeck {
  private byPlace = new Map<string, string>();
  private guests = new Map<string, Set<string>>();

  /** May `name` have `place` now? True if it already has it. */
  claim(name: string, place: string): boolean {
    const has = this.byPlace.get(place);
    if (has !== undefined && has !== name) return false;
    this.byPlace.set(place, name);
    return true;
  }

  /** `name` is over: its place is free (and its guests go with it). */
  release(name: string): void {
    for (const [place, n] of this.byPlace) {
      if (n !== name) continue;
      this.byPlace.delete(place);
      this.guests.delete(place);
    }
  }

  /** The moment at a place now, or null. */
  at(place: string): string | null {
    return this.byPlace.get(place) ?? null;
  }

  /** A visitor (`who`) joins the moment at `place`: its name, or null when none is on there. */
  join(place: string, who: string): string | null {
    const m = this.byPlace.get(place);
    if (m === undefined) return null;
    let g = this.guests.get(place);
    if (!g) this.guests.set(place, (g = new Set()));
    g.add(who);
    return m;
  }

  /** A visitor has left a place. */
  leave(place: string, who: string): void {
    this.guests.get(place)?.delete(who);
  }

  /** The visitors sitting in with the moment at `place`, by name. */
  guestsAt(place: string): readonly string[] {
    return [...(this.guests.get(place) ?? [])].sort();
  }
}

const decks = new WeakMap<LifeStage, MomentDeck>();

/** The stage's deck of moments (made on first ask). */
export function momentsOf(stage: LifeStage): MomentDeck {
  let d = decks.get(stage);
  if (!d) decks.set(stage, (d = new MomentDeck()));
  return d;
}

export default defineSystem<{ stage: LifeStage }>({
  id: 'lights.moments',
  order: 37,
  create: (ctx) => {
    momentsOf(ctx.stage);
    return { stage: ctx.stage };
  },
  update() {},
  dispose(st) {
    decks.delete(st.stage);
  },
});
