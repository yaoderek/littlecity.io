// Where a moored ship's two ropes go (Sea 37): from her rail by her bow and by her stern to the dock she lies
// alongside. Pure: her pose, her hull, and what is a dock.

import { directionOf } from '@/empire/voyage/sailing';

export interface RopeEnd {
  /** On her rail. */
  from: { x: number; z: number };
  /** On the dock, a little in from its edge. */
  to: { x: number; z: number };
  /** (Sea 47) Made fast to the rail of a ship lying between her and the dock. */
  aboard?: boolean;
}

/** Share of her length from her middle to each rope; how far from her side a dock is looked for; in from its edge. */
const AT = 0.36, REACH = 0.8, IN = 0.22;
/** Columns along her side a rope may lead forward or back to find the dock. */
const LEAD = 2.4;

/** Her bow's rope and her stern's, or null: no dock beside her. */
export function ropesOf(her: { x: number; z: number; heading: number }, hull: readonly [number, number], dock: (x: number, z: number) => boolean, ship: (x: number, z: number) => boolean = () => false): [RopeEnd, RopeEnd] | null {
  const [fx, fz] = directionOf(her.heading);
  const [long, beam] = hull;
  const at = (a: number, s: number): { x: number; z: number } => ({ x: her.x + fx * a - fz * s, z: her.z + fz * a + fx * s });
  /** The dock's edge abreast of `a` along her, on side `s`: columns out from her middle, or null. */
  const edge = (a: number, s: number): number | null => {
    for (let o = beam / 2; o <= beam / 2 + REACH; o += 0.05) {
      const p = at(a, s * o);
      if (dock(p.x, p.z) || ship(p.x, p.z)) return o;
    }
    return null;
  };
  let best: [RopeEnd, RopeEnd] | null = null, bd = Infinity;
  for (const s of [1, -1]) {
    const ends: RopeEnd[] = [];
    let far = 0;
    for (const e of [1, -1]) {
      const a = e * long * AT;
      // Nearest abreast of it; a rope leads out past her end sooner than in toward her middle, as ropes do.
      for (let k = 0; k <= LEAD && ends.length < (e === 1 ? 1 : 2); k += 0.2)
        for (const dir of k ? [e, -e] : [e]) {
          const o = edge(a + dir * k, s);
          if (o === null) continue;
          const by = at(a + dir * k, s * o);
          ends.push({ from: at(a, s * beam * 0.42), to: at(a + dir * k, s * (o + IN)), ...(dock(by.x, by.z) ? {} : { aboard: true }) });
          far += k + o;
          break;
        }
    }
    if (ends.length === 2 && far < bd) [best, bd] = [[ends[0]!, ends[1]!], far];
  }
  return best;
}
