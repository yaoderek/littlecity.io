// A hole in the walled city's walls is a way in (Fighting 56). Where a stretch of wall over the water has come down to its foot, however
// little of it, the foot goes too, and so much to either side that her carrier fits: what she sees as a hole she can sail through. Never
// a stump under the rubble that holds her up. Pure; done by ./last-battle.show.ts, as an outpost's storeys are.

import { key, keyX, keyY, keyZ, type CellKey } from '@/core/grid';
import type { World } from '@/core/world';
import { wonderOf } from '@/world/big/wonders';
import { ACROSS, ORIGIN } from '../../wonders/great-lighthouse.plan';
import { INNER_LINE, LINE } from '../../wonders/walled-city/whole';
import { stands } from './city';

/** Columns across the wall's line that are of it; its levels from which on it is wall and not foot; columns along it that make a hole, and how wide a hole is made. */
export const BREACH = { deep: 4, foot: 2, seen: 2, wide: 9 } as const;
/** Levels looked at: a tower's top is under it. */
const HIGH = 16;

interface Slice {
  /** Its columns (the slot's), and those of them that are wall. */
  all: readonly (readonly [number, number])[];
  tall: readonly (readonly [number, number])[];
  tower: boolean;
}
let rings: Slice[][] | null = null;
/** The walls as built, a column at a time along each. */
function slices(): Slice[][] {
  if (rings) return rings;
  const w = wonderOf('great-lighthouse');
  if (!w) return [];
  const top = new Uint8Array(ACROSS * ACROSS);
  for (const [c] of w.blocks) {
    const at = keyX(c) + keyZ(c) * ACROSS, y = keyY(c);
    if (y < HIGH && top[at]! <= y) top[at] = y + 1;
  }
  return (rings = [LINE, INNER_LINE].map((line, ring) => line.flatMap((a, i) => {
    const b = line[(i + 1) % line.length]!, long = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(long)), ux = (b.x - a.x) / long, uz = (b.z - a.z) / long;
    return Array.from({ length: n }, (_, k): Slice => {
      const seen = new Set<number>(), all: [number, number][] = [];
      for (let d = -BREACH.deep; d <= BREACH.deep; d += 0.5) {
        const x = Math.floor(a.x + (ux * long * k) / n - uz * d + 0.5), z = Math.floor(a.z + (uz * long * k) / n + ux * d + 0.5), at = x + z * ACROSS;
        if (x < 0 || z < 0 || x >= ACROSS || z >= ACROSS || seen.has(at) || w.height[at] !== 0 || !top[at]) continue;
        seen.add(at);
        all.push([x, z]);
      }
      const high = Math.max(0, ...all.map(([x, z]) => top[x + z * ACROSS]!));
      return { all, tall: all.filter(([x, z]) => top[x + z * ACROSS]! >= 5), tower: high > (ring ? 10 : 7) };
    });
  })));
}

const column = ([x, z]: readonly [number, number], from: number): CellKey[] => Array.from({ length: HIGH - from }, (_, i) => key(ORIGIN.x + x, from + i, ORIGIN.z + z));
/** What still stands in the holes of its walls, and beside those too narrow, to go as well; empty: every hole is a way in. */
export function breaches(w: World): CellKey[] {
  const out = new Set<CellKey>();
  for (const ring of slices()) {
    const n = ring.length, down = ring.map((s) => s.tall.length > 0 && !s.tall.some((c) => column(c, BREACH.foot).some((q) => stands(w, q))));
    for (let i = 0; i < n; i++) {
      if (!down[i] || down[(i + n - 1) % n]) continue;
      let long = 1;
      while (long < n && down[(i + long) % n]) long++;
      if (long < BREACH.seen) continue;
      // (Widened to whichever side has the fewer towers.)
      const more = Math.max(0, BREACH.wide - long);
      let from = i, least = Infinity;
      for (let back = 0; back <= more; back++) {
        let cost = Math.abs(back - more / 2) * 0.1;
        for (let k = 0; k < long + more; k++) if (ring[(i - back + k + n) % n]!.tower && !down[(i - back + k + n) % n]) cost++;
        if (cost < least) [from, least] = [i - back + n, cost];
      }
      for (let k = 0; k < long + more; k++) for (const c of ring[(from + k) % n]!.all) for (const q of column(c, 0)) if (stands(w, q)) out.add(q);
    }
  }
  return [...out];
}
