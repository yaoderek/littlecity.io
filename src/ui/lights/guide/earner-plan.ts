// (Home 30) What earns more while she waits for the boat's gold, then for her first ship's: the guide offers one thing at
// a time, buildings the town has already, each with what it adds said plainly (./half-hour.ts `earnStep`):
//
//   shop     a Plaza (free) laid at the door of a house she has: it becomes a shop (R-H07)
//   stall    a second market stall, anywhere: a Block
//   bakery   a House on another side of her windmill (R-H03, a mill house bakes): a Block. Only while the ship is waited for
//
// Pure: the ground comes in as functions, the squares go out as columns. Owner: Home.

export type Earner = 'shop' | 'stall' | 'bakery';
/** The piece each is built of (the bar's item). */
export const EARNER_PIECE = { shop: 'plaza', stall: 'stall', bakery: 'house' } as const;

export interface Col {
  x: number;
  z: number;
}
export interface EarnerGround {
  /** The ground's level here (0: the sea's). */
  level(x: number, z: number): number;
  /** Nothing stands or lies in this column. */
  bare(x: number, z: number): boolean;
  /** She may lay this piece here (her light, her land, the game's own test). */
  may(x: number, z: number, piece: 'plaza' | 'house'): boolean;
  /** On the screen, clear of the bar (default: everywhere). */
  seen?(x: number, z: number): boolean;
}
export interface EarnerPlan {
  cols: readonly Col[];
  /** The ground's level they lie on. */
  y: number;
}

const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** A house of hers as the plan reads it: its ground storey's columns and level, and what a shop in it would pay. */
export interface Home {
  cols: readonly Col[];
  y: number;
  pays: number;
}

/** Four Plaza squares, two by two, against a wall of a house of hers (or of two): where the shops pay most, then nearest `from`. */
export function planShop(g: EarnerGround, homes: readonly Home[], from: Col): (EarnerPlan & { pays: number }) | null {
  let best: (EarnerPlan & { pays: number }) | null = null, score = Infinity;
  for (const h of homes)
    for (const c of h.cols)
      for (const [dx, dz] of SIDES)
        for (const k of [1, -1]) {
          const cols = [0, 1, 2, 3].map((i) => {
            const out = 1 + (i >> 1), along = (i & 1) * k;
            return { x: c.x + dx * out + (dz ? along : 0), z: c.z + dz * out + (dx ? along : 0) };
          });
          if (!cols.every((q) => g.level(q.x, q.z) === h.y && g.bare(q.x, q.z) && g.may(q.x, q.z, 'plaza'))) continue;
          // (Every house of hers the four squares touch opens as a shop: what it adds is all of theirs.)
          const pays = homes.filter((q) => q.y === h.y && q.cols.some((a) => cols.some((b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z) === 1))).reduce((n, q) => n + q.pays, 0);
          const s = Math.hypot(c.x - from.x, c.z - from.z) + (g.seen ? cols.filter((q) => !g.seen!(q.x, q.z)).length * 6 : 0) - pays * 1000;
          if (s < score) [best, score] = [{ cols, y: h.y, pays }, s];
        }
  return best;
}

/** One House beside a windmill of hers, touching no other house (it would be one with it) and no other windmill, a side of it open for its door. */
export function planBakery(g: EarnerGround, mills: readonly Col[], solid: (x: number, z: number) => boolean): EarnerPlan | null {
  let best: EarnerPlan | null = null, hidden = Infinity;
  for (const m of mills)
    for (const [dx, dz] of SIDES) {
      const c = { x: m.x + dx, z: m.z + dz }, y = g.level(m.x, m.z);
      if (y <= 0 || g.level(c.x, c.z) !== y || !g.bare(c.x, c.z) || !g.may(c.x, c.z, 'house')) continue;
      const round = SIDES.map(([ax, az]) => ({ x: c.x + ax, z: c.z + az })).filter((q) => q.x !== m.x || q.z !== m.z);
      if (round.some((q) => solid(q.x, q.z)) || !round.some((q) => g.level(q.x, q.z) === y && g.bare(q.x, q.z))) continue;
      const h = g.seen && !g.seen(c.x, c.z) ? 1 : 0;
      if (h < hidden) [best, hidden] = [{ cols: [c], y }, h];
    }
  return best;
}
