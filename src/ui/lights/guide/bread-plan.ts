// (Slice 04e) Where the bread chain fits by her stall, so the guide can lay each part's squares on the ground as a pale
// ghost, one part at a time: the field (four Garden squares, two by two), the Windmill on a square touching the
// field, the bakery (a House) on the square past the Windmill, all on one level:
//
//      F F M B          F  field: four Garden squares (a wheat field once a Windmill stands within two)
//      F F              M  the Windmill, touching the field
//                       B  the bakery: a House right beside the Windmill (a Mill house, which bakes in an Empire)
//
// turned any of the four ways, the Windmill at either row of the field's side. The bakery's other sides keep clear of
// any other House or Windmill (a House touching another is one house; a House touching another Windmill would bake
// for that one), and one of them is open ground for its door. What she has built already counts: a plan that holds
// her field (or her Windmill) is taken before any other, so the plan follows her hand. The nearest to her stall wins
// among the rest (its loaves walk there: a short walk carries all of them), in sight first; never on the ring of
// squares round the stall, its counter (the way up to it) or the fire.
// Pure: the ground comes in as functions, the plan goes out as columns. Owner: Slice.

export type BreadPart = 'field' | 'mill' | 'bakery';
/** What the guide asks for (Home 36: the field and the Windmill, no more). The plan keeps room past them for a bakery she may find. */
export const BREAD_PARTS: readonly BreadPart[] = ['field', 'mill'];

/** The piece each part is built of (the bar's item). */
export const BREAD_PIECE: Readonly<Record<BreadPart, 'garden' | 'windmill' | 'house'>> = { field: 'garden', mill: 'windmill', bakery: 'house' };

export interface BreadGround {
  /** The ground's level here (0: the sea's); land is above it. */
  level(x: number, z: number): number;
  /** What stands in this column now: a part's own piece of hers, anything else, or nothing. */
  has(x: number, z: number): 'garden' | 'windmill' | 'house' | 'other' | null;
  /** She may set this part's piece here (her light, her land, the game's own test). */
  may(x: number, z: number, part: BreadPart): boolean;
  /** On the screen, clear of the bar (default: everywhere). */
  seen?(x: number, z: number): boolean;
}

export interface BreadPlan {
  field: { x: number; z: number }[];
  mill: { x: number; z: number };
  bakery: { x: number; z: number };
  /** The ground's level the three stand on. */
  y: number;
}

/** A part's columns in a plan. */
export const colsOf = (p: BreadPlan, part: BreadPart): readonly { x: number; z: number }[] => (part === 'field' ? p.field : part === 'mill' ? [p.mill] : [p.bakery]);

const SIDES: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** The layouts with the field's corner at (x, z): the Windmill on each side, at either row, the bakery past it. */
function layouts(x: number, z: number): { mill: { x: number; z: number }; bakery: { x: number; z: number } }[] {
  const out = [];
  for (const [dx, dz] of SIDES)
    for (const k of [0, 1]) {
      // The square just outside the field on this side, at row k of it.
      const mx = dx > 0 ? x + 2 : dx < 0 ? x - 1 : x + k;
      const mz = dz > 0 ? z + 2 : dz < 0 ? z - 1 : z + k;
      out.push({ mill: { x: mx, z: mz }, bakery: { x: mx + dx, z: mz + dz } });
    }
  return out;
}

/**
 * The nearest bread chain that fits within `reach` columns of `from` (her stall's counter), or null. `keep`: columns
 * whose ring is kept clear (her stall itself, its counter, the fire); `from` by default.
 */
export function planBread(g: BreadGround, from: { x: number; z: number }, reach = 12, keep: readonly { x: number; z: number }[] = [from]): BreadPlan | null {
  let best: BreadPlan | null = null, bestScore = Infinity;
  const fx = Math.floor(from.x), fz = Math.floor(from.z);
  const fit = (c: { x: number; z: number }, part: BreadPart, y: number): 0 | 1 | -1 => {
    if (g.level(c.x, c.z) !== y) return -1;
    const h = g.has(c.x, c.z);
    if (h === BREAD_PIECE[part]) return 1;
    return h === null && g.may(c.x, c.z, part) ? 0 : -1;
  };
  for (let z = fz - reach; z <= fz + reach; z++)
    for (let x = fx - reach; x <= fx + reach; x++) {
      const y = g.level(x, z);
      if (y <= 0) continue;
      const field = [{ x, z }, { x: x + 1, z }, { x, z: z + 1 }, { x: x + 1, z: z + 1 }];
      let built = 0, ok = true;
      for (const c of field) {
        const f = fit(c, 'field', y);
        if (f < 0) ok = false;
        built += f;
      }
      if (!ok) continue;
      for (const l of layouts(x, z)) {
        const m = fit(l.mill, 'mill', y), b = fit(l.bakery, 'bakery', y);
        if (m < 0 || b < 0) continue;
        // The bakery's other sides: no other House or Windmill touching it, and open ground for its door.
        let door = false, clear = true;
        for (const [dx, dz] of SIDES) {
          const n = { x: l.bakery.x + dx, z: l.bakery.z + dz };
          if (n.x === l.mill.x && n.z === l.mill.z) continue;
          const h = g.has(n.x, n.z);
          if (h === 'house' || h === 'windmill') clear = false;
          if (h === null && g.level(n.x, n.z) > 0) door = true;
        }
        // Nor another House touching the Windmill (it would be a bakery of its own).
        for (const [dx, dz] of SIDES) {
          const n = { x: l.mill.x + dx, z: l.mill.z + dz };
          if (n.x === l.bakery.x && n.z === l.bakery.z) continue;
          if (g.has(n.x, n.z) === 'house') clear = false;
        }
        if (!clear || !door) continue;
        const all = [...field, l.mill, l.bakery];
        // (Her stall's own ring is kept clear: its counter and the way up to it.)
        if (all.some((c) => keep.some((k) => Math.abs(c.x - Math.floor(k.x)) <= 1 && Math.abs(c.z - Math.floor(k.z)) <= 1))) continue;
        const hidden = g.seen ? all.filter((c) => !g.seen!(c.x, c.z)).length : 0;
        const score = Math.hypot(l.bakery.x - from.x, l.bakery.z - from.z) + hidden * 6 - (built + m + b) * 40;
        if (score < bestScore) {
          bestScore = score;
          best = { field, mill: l.mill, bakery: l.bakery, y };
        }
      }
    }
  return best;
}

/** The first part of a plan not yet standing, or null: all are. */
export function nextBreadPart(plan: BreadPlan, g: Pick<BreadGround, 'has'>): BreadPart | null {
  return BREAD_PARTS.find((p) => colsOf(plan, p).some((c) => g.has(c.x, c.z) !== BREAD_PIECE[p])) ?? null;
}
