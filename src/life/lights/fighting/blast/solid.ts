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
  /** (World 24) Hollow within this wide at each height, from the foot up: a sea wall whose inner face leans. */
  inner?: Outline;
  /** (World 24) Only a stretch of it stands: so many degrees either side of a bearing (0 east, 90 south). */
  arc?: { readonly bearing: number; readonly half: number };
}

/** An outline's radius at a height over its foot (above its top: its top's). */
function radiusAt(o: Outline, h: number): number {
  for (let i = 1; i < o.length; i++) {
    const [r1, h1] = o[i]!, [r0, h0] = o[i - 1]!;
    if (h <= h1) return h1 > h0 ? r0 + ((r1 - r0) * Math.max(0, h - h0)) / (h1 - h0) : Math.max(r0, r1);
  }
  return o[o.length - 1]![0];
}
const offArc = (s: Solid, x: number, z: number): boolean => !!s.arc && Math.abs((((Math.atan2(z - s.z, x - s.x) * 180) / Math.PI - s.arc.bearing + 900) % 360) - 180) > s.arc.half;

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
    if (d > s.widest || d < (s.hollow ?? 0) || h > s.top || h < s.outline[0]![1] || offArc(s, x, z)) continue;
    const within = s.inner ? radiusAt(s.inner, h) : 0;
    if (d < within) continue;
    // (Nearer its inner face: that is the one struck.)
    if (s.inner && d <= radiusAt(s.outline, h) && d - within < radiusAt(s.outline, h) - d) return { nx: (s.x - x) / d, nz: (s.z - z) / d, r: d };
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

/** (World 24) How much of the way from (x, z) out to an eye at (ex, ez), `y` high, is clear of what stands drawn (0.3 to 1): the eye comes in so far, and a wall is never between it and her. `block`: whether a block stands at a point, where those count too. */
export function clearShare(x: number, z: number, ex: number, y: number, ez: number, block?: (x: number, y: number, z: number) => boolean): number {
  const far = Math.hypot(ex - x, ez - z);
  if (!solids.size || far < 0.5) return 1;
  // (Past the eye too: it stands a little off the face.)
  for (let d = 1; d <= far + 1.5; d += 0.3) {
    const px = x + ((ex - x) * d) / far, pz = z + ((ez - z) * d) / far;
    if (d <= far + 0.6 && inSolid(px, y, pz)) return Math.max(0.3, Math.min(1, (d - 0.6) / far));
    if (block?.(px, y, pz)) return Math.max(0.3, Math.min(1, (d - 1.5) / far));
  }
  return 1;
}

/** The top (world units) of what stands drawn over a column's point, or null: nothing. */
export function solidTop(x: number, z: number): number | null {
  let top: number | null = null;
  for (const s of solids.values()) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d > s.widest || d < (s.hollow ?? 0) || offArc(s, x, z) || (s.inner && d < s.inner[0]![0])) continue;
    for (const [r, h] of s.outline) if (r >= d) top = Math.max(top ?? -Infinity, s.foot + h);
  }
  return top;
}
