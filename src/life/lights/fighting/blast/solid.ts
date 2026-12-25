// What stands at sea as a drawing, not as blocks or land, and stops a ball (Lighthouses 11, Derek 2026-12-24: "make them
// undestroyable, but have the shot explode on it. Right now cannon shots just pass through it."): the lighthouses' towers
// and the Red Fort (../../nations/nations.system.ts).
//
// Whoever draws one says so here with its drawn shape (`standSolid`): round its middle, so
// wide at each height. The one trace every ball flies (./arc.ts `strikeOf`) asks `inSolid` beside the blocks and the land; a
// ball that meets one bursts on it (./hit.ts `stoneAt`) and harms nothing. Pure; empty where nothing is drawn (tests).

/** How wide a thing stands at each height over its foot: [radius, height], from the foot up (world units). */
export type Outline = readonly (readonly [number, number])[];

export interface Solid {
  x: number;
  z: number;
  /** The height of its foot (world units). */
  foot: number;
  outline: Outline;
  /** Hollow within so many columns of its middle (a palisade's ring). */
  hollow?: number;
}

const solids = new Map<string, Solid & { widest: number; top: number }>();

/** This stands there now; null: no more. */
export function standSolid(id: string, s: Solid | null): void {
  if (s) solids.set(id, { ...s, widest: Math.max(...s.outline.map(([r]) => r)), top: s.outline[s.outline.length - 1]![1] });
  else solids.delete(id);
}

/** Whether anything drawn stands at all. */
export const anySolid = (): boolean => solids.size > 0;

/** The way a struck face looks: out over the ground, a unit long. */
export interface Face {
  nx: number;
  nz: number;
  /** How far round it bends: the thing's radius there (columns). */
  r?: number;
}

/** The face of the drawn thing a point (world units) is inside, or null: inside none. */
export function inSolid(x: number, y: number, z: number): Face | null {
  for (const s of solids.values()) {
    const d = Math.hypot(x - s.x, z - s.z), h = y - s.foot;
    if (d > s.widest || d < (s.hollow ?? 0) || h > s.top || h < s.outline[0]![1]) continue;
    for (let i = 1; i < s.outline.length; i++) {
      const [r1, h1] = s.outline[i]!;
      if (h > h1) continue;
      const [r0, h0] = s.outline[i - 1]!;
      if (d <= (h1 > h0 ? r0 + ((r1 - r0) * (h - h0)) / (h1 - h0) : Math.max(r0, r1))) return d > 1e-6 ? { nx: (x - s.x) / d, nz: (z - s.z) / d, r: d } : { nx: 1, nz: 0 };
      break;
    }
  }
  return null;
}

/** The top (world units) of what stands drawn over a column's point, or null: nothing. */
export function solidTop(x: number, z: number): number | null {
  let top: number | null = null;
  for (const s of solids.values()) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d > s.widest || d < (s.hollow ?? 0)) continue;
    for (const [r, h] of s.outline) if (r >= d) top = Math.max(top ?? -Infinity, s.foot + h);
  }
  return top;
}
