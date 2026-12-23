// Reads the town a few times a second and turns it into the strip's one number: how many live here.
// Copes with there being no town yet (a town still loading).

import type { ShapePlan } from '@/resolve/plan';
// The count lives in people.lib.ts now, shared with Empire's people (design 6.2).
import { housedPeople } from '@/rules/life/people.lib';
import { keptBy, shapeParts } from '@/resolve/parts';

export interface StatsView {
  population: number | null;
}

/** How often a new view is made (ms). */
const EVERY = 250;

const peopleIn = keptBy((part: ShapePlan) => housedPeople(part.structures.values()));

export interface StatsWatchOptions {
  /** The town's shape, read at call time (it changes with every edit). */
  shape?: () => Pick<ShapePlan, 'structures'> | null;
}

export function createStatsWatch(opts: StatsWatchOptions = {}) {
  let last = -Infinity;
  // Everyone the town houses, by the same rule as the plan's residents (L21) but without its cap; counted
  // again only when the shape's structures change (they change only on edits).
  let censusOf: object | null = null;
  let total = 0;

  function population(): number | null {
    const shape = opts.shape?.();
    if (!shape) return null;
    if (shape.structures !== censusOf) {
      censusOf = shape.structures;
      // (Platform 33: a district's people counted once; only one that is new is counted again.)
      total = shapeParts(shape as ShapePlan).reduce((n, part) => n + peopleIn(part), 0);
    }
    return total;
  }

  return {
    update(now: number): StatsView | null {
      if (now - last < EVERY) return null;
      last = now;
      return { population: population() };
    },
  };
}
