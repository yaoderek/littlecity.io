// What one more building would change (Home 06c), the pure part. Owner: Home. While a productive piece is held
// over a square, the town draws in pencil who it would feed (./lines.ts): the takers its good would be carried
// to and the homes it would reach. Read from the rules' own tables (who takes what, how far a load goes, how far
// a home walks to a seller or a source), never a rule of its own; steps are counted along the grid, the least a
// walk can be, as the rules do between an edit and its dressing.
//
//   a Windmill   its flour to the nearest bakeries a carrier reaches (three at most, as the rules feed three)
//   a Stall     the homes within a seller's walk of its counter
//   a source    (any piece that makes a good a home eats) the homes within its own walk, as well
//
// The nearest five at most, so the lines stay few.

import { keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { Producer, ProducerKind } from '@/empire/lights-api';
import { MAKES } from '@/empire/lights/home/chains';
import { INGREDIENTS, SELLING } from '@/empire/lights/home/goods';
import { CARRY, EATEN, LINK_TAKERS } from '@/empire/lights/home/tuning';
import type { ShapePlan } from '@/resolve/plan';

/** The tray's pieces that stand as a working building by themselves, and the building each becomes. */
export const HELD_PRODUCER: Readonly<Record<string, ProducerKind>> = { stall: 'stall', windmill: 'windmill' };

/** The most lines drawn at once (the nearest). */
export const MOST_LINES = 5;

export interface Reached {
  /** Where the line ends: a taker's door (where its gold rises), or a home's. */
  at: CellKey;
  who: 'taker' | 'home';
  /** Steps along the grid from the held square. */
  steps: number;
}

const stepsBetween = (a: CellKey, b: CellKey): number => Math.abs(keyX(a) - keyX(b)) + Math.abs(keyZ(a) - keyZ(b));

/** Who `piece` standing on `at` would feed: its takers and the homes its good would reach, nearest first, at most MOST_LINES. */
export function reachOf(piece: ProducerKind, at: CellKey, producers: readonly Pick<Producer, 'kind' | 'at'>[], homes: readonly CellKey[]): Reached[] {
  const out: Reached[] = [];
  const made = MAKES[piece];
  if (made) {
    const takers = producers
      .filter((p) => made.to.includes(p.kind))
      .map((p) => ({ at: p.at, who: 'taker' as const, steps: stepsBetween(at, p.at) }))
      .filter((r) => r.steps < CARRY.reach)
      .sort((a, b) => a.steps - b.steps)
      .slice(0, LINK_TAKERS);
    out.push(...takers);
  }
  const eaten = made && made.good !== 'ship' && !INGREDIENTS.has(made.good);
  const walk = Math.max(SELLING.has(piece) ? EATEN.seller : 0, eaten ? EATEN.source : 0);
  if (walk > 0)
    for (const h of homes) {
      const steps = stepsBetween(at, h);
      if (steps <= walk) out.push({ at: h, who: 'home', steps });
    }
  return out.sort((a, b) => a.steps - b.steps || a.at - b.at).slice(0, MOST_LINES);
}

/**
 * The town's homes, each as the ground cell of its footprint (a house a producer stands in, a bakery or a shop,
 * is not a home). `anchors`: the producers' anchors (the smallest cell of each, from their keys).
 */
export function homeCells(shape: Pick<ShapePlan, 'structures'>, anchors: ReadonlySet<number>): CellKey[] {
  const out: CellKey[] = [];
  for (const s of shape.structures.values()) {
    if (s.kind !== 'house' || s.cells.length === 0 || anchors.has(s.cells[0]!)) continue;
    let low = s.cells[0]!;
    for (const c of s.cells) if (keyY(c) < keyY(low)) low = c;
    out.push(low);
  }
  return out;
}

/** A producer's anchor from its key (`kind@anchor`), or NaN. */
export const anchorOfKey = (k: string): number => Number(k.slice(k.indexOf('@') + 1));
